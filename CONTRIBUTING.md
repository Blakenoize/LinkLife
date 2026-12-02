# Contributing to LINKLIFE

Thank you for helping a tiny digital creature grow. Contributions of all
sizes are welcome: bug reports, translations, new visual parts, tests, docs.

## Ground rules

LINKLIFE has a few non-negotiable principles. Pull requests that break them
cannot be merged:

* **No servers, no backend, no accounts.** Everything runs on the device.
* **No trackers, analytics, ads or third-party requests** — including fonts and CDNs.
* **No paid or AI APIs.**
* **No dark patterns**: no real-money mechanics, loot boxes, artificial waits
  or punishment for being away. Creatures never die.
* **Untrusted input stays untrusted.** Never use `eval`, `new Function`,
  `innerHTML`/`dangerouslySetInnerHTML` with data from a creature.
* **Honesty.** Don't present local data as verified, and don't claim features
  that don't exist.

## Getting started

```bash
npm ci
npm run dev          # http://localhost:5173
npm run check        # typecheck + lint + unit tests + build
npx playwright install chromium   # once
npm run e2e          # end-to-end tests against the production build
```

Node.js 20.19+ (22 recommended).

## Where things live

See [ARCHITECTURE.md](ARCHITECTURE.md). Game rules belong in `src/core` and
must stay free of React and browser-only APIs (Web Crypto is fine).

## Changing the data format

The link format is a public contract ([PROTOCOL.md](PROTOCOL.md)).

* Never reorder loci, enums or mutation ids — only append.
* A change to the binary layout needs a new `FORMAT_VERSION`, a decoder path
  for the previous version, a migration test and a PROTOCOL.md update.
* A change to how DNA looks needs a new `RENDERER_VERSION`.

## Translations

Add a file in `src/i18n/` typed as `Messages` (TypeScript will list every
missing key), register it in `src/i18n/index.tsx`, and run the i18n tests.

## Pull requests

* Keep PRs focused; describe what and why.
* Add or update tests. `npm run check` and `npm run e2e` must pass.
* Use clear commit messages.
* By contributing you agree that your work is licensed under the MIT License.

Please follow our [Code of Conduct](CODE_OF_CONDUCT.md).
