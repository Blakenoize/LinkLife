# AGENTS.md — guidance for AI coding agents

This file tells automated agents (and humans in a hurry) how to work on
LINKLIFE safely. Read [ARCHITECTURE.md](ARCHITECTURE.md) and
[PROTOCOL.md](PROTOCOL.md) first.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` |
| Dev server | `npm run dev` |
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit tests | `npm test` |
| Production build | `npm run build` |
| All of the above | `npm run check` |
| E2E tests | `npx playwright install chromium` once, then `npm run e2e` |

Run `npm run check` before every commit; run `npm run e2e` when you touch UI,
the codec, storage or the service worker.

## Hard constraints

* No backend, network calls, analytics, trackers, external fonts or CDNs.
* No paid or AI APIs. No real-money mechanics, loot boxes, timers designed to
  pressure players, or permanent death.
* Treat every link, file and stored record as untrusted. Never use `eval`,
  `new Function`, `innerHTML` or `dangerouslySetInnerHTML` with creature data.
* `src/core` and `src/codec` must not import React or UI code.
* Renderer v1 (`src/render/CreatureSvg.tsx`, `src/render/phenotype.ts`) and the
  legacy genome (`src/core/genetics.ts`) are **frozen**: the golden tests in
  `tests/unit/legacy-compat.test.ts` must keep passing unchanged. Never edit
  `tests/fixtures/legacy-v1_0.json`.
* Randomness for new eggs: `crypto.getRandomValues` + rejection sampling only.
  Derived traits: LL-PRNG-2 (`src/core/genesis/rng.ts`). Never change it for
  existing genome versions.
* Origin and LifeCoins stay disabled until an official update ships their
  content. Never fake discoveries, global counts or scarcity.
* Never reorder loci, enum lists, mutation ids or journey events — append only.
  Binary layout changes need a new `FORMAT_VERSION` plus migration and tests.
  Visual changes for the same DNA need a new `RENDERER_VERSION`.
* All visible text goes through `src/i18n` (English and German must both be
  complete — the type system and `tests/unit/i18n.test.ts` enforce it).
* Do not claim something was tested, deployed or verified unless you ran it.
* Do not present local values (age, stats, achievements) as globally verified.

## Conventions

* TypeScript strict mode, `noUncheckedIndexedAccess`. Prefer pure functions
  that take `now` explicitly instead of reading the clock.
* Deterministic randomness: `createRng(hashSeed(...))`. Fresh entropy:
  `randomId()` / `randomSeed()` from `src/core/ids.ts`.
* Animate only `transform` and `opacity`; respect `data-motion="reduced"`.
* Keep dependencies minimal; justify any new runtime dependency in the PR.
