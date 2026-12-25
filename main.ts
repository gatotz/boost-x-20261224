// Entrypoint for make.fun boost-x-daily-20261224-2000 (Node.js 22+, stdlib only).
// Validates POSTS.json in MAKEFUN_BOT_DIR (default /bot) and copies it byte-for-byte
// to MAKEFUN_OUTPUT_DIR/POSTS.json (default /output), printing nothing on success.

import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SOURCE_PATH = join(BOT_DIR, 'POSTS.json');
const DEST_PATH = join(OUTPUT_DIR, 'POSTS.json');
const STATUS_URL_RE = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/([1-9][0-9]*)$/;
const FORBIDDEN_HANDLE = 'makefunai';
const MAX_POSTS = 4;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

let stat: ReturnType<typeof lstatSync>;
try {
  stat = lstatSync(SOURCE_PATH);
} catch (err) {
  fail(`POSTS.json could not be inspected in ${BOT_DIR}: ${(err as Error).message}`);
}

if (!stat.isFile()) {
  fail('POSTS.json must be a regular file (not a directory or symlink).');
}

let rawBytes: Buffer;
try {
  rawBytes = readFileSync(SOURCE_PATH);
} catch (err) {
  fail(`POSTS.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

if (rawBytes.length === 0) {
  fail('POSTS.json is empty.');
}

const raw = rawBytes.toString('utf8');
if (raw.charCodeAt(0) === 0xfeff) {
  fail('POSTS.json must not start with a UTF-8 BOM.');
}

if (raw.trim().length === 0) {
  fail('POSTS.json is empty.');
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json root must be a JSON object.');
}

const record = parsed as Record<string, unknown>;
const keys = Object.keys(record);
if (keys.length !== 1 || keys[0] !== 'posts' || !Array.isArray(record.posts)) {
  fail('POSTS.json must be an object containing only a "posts" array.');
}

const posts = record.posts;
if (posts.length === 0 || posts.length > MAX_POSTS) {
  fail(`POSTS.json "posts" must contain between 1 and ${MAX_POSTS} URLs.`);
}

let expectedHandle: string | null = null;
const seenIds = new Set<string>();

for (let i = 0; i < posts.length; i += 1) {
  const entry = posts[i];
  if (typeof entry !== 'string') {
    fail(`POSTS.json entry ${i} must be a string URL.`);
  }
  const match = STATUS_URL_RE.exec(entry);
  if (!match) {
    fail(`POSTS.json entry ${i} is not a valid X/Twitter status URL: ${entry}`);
  }
  const handle = match[1].toLowerCase();
  const statusId = match[2];

  if (handle === FORBIDDEN_HANDLE) {
    fail(`POSTS.json entry ${i} cannot be a post from @${FORBIDDEN_HANDLE}.`);
  }
  if (expectedHandle === null) {
    expectedHandle = handle;
  } else if (handle !== expectedHandle) {
    fail(`POSTS.json entry ${i} handle @${handle} does not match @${expectedHandle}.`);
  }
  if (seenIds.has(statusId)) {
    fail(`POSTS.json entry ${i} duplicates status ID ${statusId}.`);
  }
  seenIds.add(statusId);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(DEST_PATH, rawBytes);
