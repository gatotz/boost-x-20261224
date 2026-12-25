/**
 * make.fun boost-x-daily-20261224-2000 deterministic entrypoint (Node.js 22+).
 *
 * Reads POSTS.json from MAKEFUN_BOT_DIR (defaults to /bot), verifies that it
 * satisfies every structural and URL constraint for a Boost X entry, and copies
 * the original bytes verbatim to MAKEFUN_OUTPUT_DIR/POSTS.json (defaults to
 * /output) without touching the output directory on validation failure.
 */

import { lstatSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TextDecoder } from 'node:util';

interface EntryPaths {
  readonly inputFile: string;
  readonly targetDir: string;
  readonly targetFile: string;
}

const MAX_FILE_BYTES = 16 * 1024;
const MAX_POST_COUNT = 4;
const MIN_POST_COUNT = 1;
const EXCLUDED_ACCOUNT = 'makefunai';
const X_STATUS_PATTERN = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/([1-9][0-9]{0,24})$/;

class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function resolveEntryPaths(env: NodeJS.ProcessEnv): EntryPaths {
  const inputDir = env.MAKEFUN_BOT_DIR ?? '/bot';
  const targetDir = env.MAKEFUN_OUTPUT_DIR ?? '/output';
  return {
    inputFile: join(inputDir, 'POSTS.json'),
    targetDir,
    targetFile: join(targetDir, 'POSTS.json'),
  };
}

function loadRegularFileBytes(filePath: string): Buffer {
  let info: ReturnType<typeof lstatSync>;
  try {
    info = lstatSync(filePath);
  } catch (cause) {
    throw new ValidationError(`unable to inspect ${filePath}: ${(cause as Error).message}`);
  }

  if (info.isSymbolicLink()) {
    throw new ValidationError('POSTS.json must not be a symbolic link');
  }
  if (!info.isFile()) {
    throw new ValidationError('POSTS.json must be a regular file');
  }
  if (info.size === 0) {
    throw new ValidationError('POSTS.json is empty');
  }
  if (info.size > MAX_FILE_BYTES) {
    throw new ValidationError(`POSTS.json exceeds ${MAX_FILE_BYTES} bytes`);
  }

  try {
    const bytes = readFileSync(filePath);
    if (bytes.length === 0) {
      throw new ValidationError('POSTS.json is empty');
    }
    if (bytes.length > MAX_FILE_BYTES) {
      throw new ValidationError(`POSTS.json exceeds ${MAX_FILE_BYTES} bytes`);
    }
    return bytes;
  } catch (cause) {
    if (cause instanceof ValidationError) {
      throw cause;
    }
    throw new ValidationError(`unable to read ${filePath}: ${(cause as Error).message}`);
  }
}

function decodeStrictUtf8(bytes: Buffer): string {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    throw new ValidationError('POSTS.json must not contain a UTF-8 byte order mark');
  }
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text: string;
  try {
    text = decoder.decode(bytes);
  } catch {
    throw new ValidationError('POSTS.json is not valid UTF-8');
  }
  if (text.trim().length === 0) {
    throw new ValidationError('POSTS.json contains only whitespace');
  }
  return text;
}

function validatePostList(rawJson: string): readonly string[] {
  let document: unknown;
  try {
    document = JSON.parse(rawJson);
  } catch (cause) {
    throw new ValidationError(`invalid JSON syntax: ${(cause as Error).message}`);
  }

  if (document === null || typeof document !== 'object' || Array.isArray(document)) {
    throw new ValidationError('root JSON value must be an object');
  }

  const obj = document as Record<string, unknown>;
  const propNames = Object.keys(obj);
  if (propNames.length !== 1 || propNames[0] !== 'posts' || !Object.hasOwn(obj, 'posts')) {
    throw new ValidationError('root JSON object must define only the "posts" property');
  }

  const list = obj.posts;
  if (!Array.isArray(list)) {
    throw new ValidationError('"posts" must be an array of status URLs');
  }
  if (list.length < MIN_POST_COUNT || list.length > MAX_POST_COUNT) {
    throw new ValidationError(`"posts" must contain between ${MIN_POST_COUNT} and ${MAX_POST_COUNT} entries`);
  }

  let accountHandle: string | undefined;
  const uniqueStatusIds = new Set<string>();
  const validated: string[] = [];

  for (let index = 0; index < list.length; index += 1) {
    const item = list[index];
    if (typeof item !== 'string') {
      throw new ValidationError(`posts[${index}] must be a string`);
    }
    const parsed = X_STATUS_PATTERN.exec(item);
    if (!parsed) {
      throw new ValidationError(`posts[${index}] must be a canonical https://x.com/<handle>/status/<id> URL`);
    }

    const author = parsed[1].toLowerCase();
    const id = parsed[2];

    if (author === EXCLUDED_ACCOUNT) {
      throw new ValidationError(`posts[${index}] cannot reference @${EXCLUDED_ACCOUNT}`);
    }
    if (accountHandle === undefined) {
      accountHandle = author;
    } else if (author !== accountHandle) {
      throw new ValidationError(`posts[${index}] author @${author} does not match @${accountHandle}`);
    }
    if (uniqueStatusIds.has(id)) {
      throw new ValidationError(`posts[${index}] repeats status id ${id}`);
    }

    uniqueStatusIds.add(id);
    validated.push(item);
  }

  return validated;
}

function writeVerbatim(paths: EntryPaths, payload: Buffer): void {
  try {
    mkdirSync(paths.targetDir, { recursive: true });
    if (!statSync(paths.targetDir).isDirectory()) {
      throw new ValidationError(`output path is not a directory: ${paths.targetDir}`);
    }
    writeFileSync(paths.targetFile, payload, { flag: 'w' });
  } catch (cause) {
    if (cause instanceof ValidationError) {
      throw cause;
    }
    throw new ValidationError(`unable to write ${paths.targetFile}: ${(cause as Error).message}`);
  }
}

function run(): void {
  const paths = resolveEntryPaths(process.env);
  const payload = loadRegularFileBytes(paths.inputFile);
  const text = decodeStrictUtf8(payload);
  validatePostList(text);
  writeVerbatim(paths, payload);
}

try {
  run();
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`boost-x-20261224: ${reason}\n`);
  process.exitCode = 1;
}
