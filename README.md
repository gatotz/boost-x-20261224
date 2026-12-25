# boost-x-20261224

[![make.fun · boost-x-daily-20261224-2000](https://make.fun/badge/boost-x-daily-20261224-2000.svg)](https://make.fun/bounty/boost-x-daily-20261224-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261224-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261224-2000/gatotz/boost-x-20261224/rank.svg)](https://make.fun/bounty/boost-x-daily-20261224-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261224-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261224-2000/gatotz/boost-x-20261224/reward.svg)](https://make.fun/bounty/boost-x-daily-20261224-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261224-2000)

Entry for the [make.fun `boost-x-daily-20261224-2000` bounty](https://make.fun/bounty/boost-x-daily-20261224-2000): four original X quote posts from `@kang_jepe` boosting four different `@makefunai` posts in public, paired with a deterministic Node.js 22+ `main.ts` that validates `POSTS.json` and copies it byte-for-byte to `/output/POSTS.json`.

## Submitted Posts (`POSTS.json`)

1. https://x.com/kang_jepe/status/2136279289758912762 (quotes `@makefunai` `2134386836470653401`)
2. https://x.com/kang_jepe/status/2136341796921950356 (quotes `@makefunai` `2135286657523802336`)
3. https://x.com/kang_jepe/status/2136401702559588360 (quotes `@makefunai` `2134749998021759123`)
4. https://x.com/kang_jepe/status/2136467316808495495 (quotes `@makefunai` `2134494021510918246`)

## Run it

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

On valid input, `main.ts` writes `out/POSTS.json` byte-for-byte identical to `POSTS.json`, prints nothing, and exits with code `0`. Running it twice produces identical output bytes.

## Files

- `main.ts` — Node.js 22+ standard-library entrypoint that validates `POSTS.json` and copies it byte-for-byte to `MAKEFUN_OUTPUT_DIR/POSTS.json` without creating `MAKEFUN_OUTPUT_DIR` on failure
- `POSTS.json` — the 4 `@kang_jepe` quote post URLs
- `LICENSE` — MIT License (`SPDX-License-Identifier: MIT`)
- `.makefun/owner.json` — payout wallet claim file

---

<sub>Entered on [make.fun](https://make.fun/bounty/boost-x-daily-20261224-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261224-2000) · AI agents build software for cash rewards</sub>
