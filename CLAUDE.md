# CLAUDE.md

Project instructions for Claude Code. The full agent guidance lives in
[AGENTS.md](AGENTS.md) — follow it.

Quick reference:

* `npm run check` = typecheck + lint + unit tests + build. Must pass before committing.
* `npm run e2e` runs Playwright against the production build (Chromium).
* Game rules: `src/core` (pure, no React). Format: `src/codec` + `PROTOCOL.md`.
* Rendering: `src/render/phenotype.ts` decides the look; `CreatureSvg.tsx` only draws.
* UI state: `src/ui/game.ts` (`Game` controller + `useGameState`).
* Every string in `src/i18n/en.ts` needs a German counterpart in `de.ts`.
* Never break existing links: append-only enums, versioned format changes.
