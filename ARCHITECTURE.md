# Architecture

LINKLIFE is a static web app. There is no server, no API and no database:
every computation runs on the player's device, and the only way data leaves
the device is when the player deliberately shares a link or a file.

```
┌───────────────────────────── browser ─────────────────────────────┐
│                                                                   │
│   src/ui  (React)  ──uses──►  src/core  (pure TypeScript rules)   │
│      │                            ▲                               │
│      │                            │                               │
│      ├──► src/render  (DNA → phenotype → SVG)                     │
│      ├──► src/codec   (binary format, links, files, validation)   │
│      ├──► src/storage (IndexedDB, via the codec)                  │
│      ├──► src/share   (captions, QR, PNG cards, downloads)        │
│      └──► src/i18n    (English, German)                           │
│                                                                   │
│   public/ + generated sw.js  →  offline cache (service worker)    │
└───────────────────────────────────────────────────────────────────┘
```

## Modules

| Module | Responsibility | Depends on React? |
|---|---|---|
| `src/core/random.ts` | Seeded PRNG (mulberry32), seed hashing | no |
| `src/core/ids.ts` | Web Crypto ids and seeds | no |
| `src/core/types.ts` | Data model | no |
| `src/core/genetics.ts` | Loci, alleles, dominance, trait expression | no |
| `src/core/species.ts` | The six families and their palette constraints | no |
| `src/core/personality.ts` | Personality effects on behaviour | no |
| `src/core/mutation.ts` | Mutation catalogue and deterministic rolls | no |
| `src/core/rarity.ts` | Transparent rarity score | no |
| `src/core/evolution.ts` | Stages, XP thresholds, aspects | no |
| `src/core/simulation.ts` | Time catch-up, actions, moods | no |
| `src/core/journey.ts` | Journey entries, trimming | no |
| `src/core/lineage.ts` | Snapshots, adoption, parallel timelines | no |
| `src/core/breeding.ts` | Recombination, inheritance | no |
| `src/core/achievements.ts` | Local achievement rules | no |
| `src/core/genesis/rng.ts` | LL-PRNG-2, rejection sampling, crypto draws | no |
| `src/core/genesis/rarity.ts` | Birth rarity over 10⁸ outcomes | no |
| `src/core/genesis/catalog.ts` | Genesis variant tables, compatibility, evolution paths | no |
| `src/core/genesis/genome.ts` | Genome v2: expression, generation, genetic points | no |
| `src/core/genesis/upgrade.ts` | Legacy → Genesis allele translation (breeding only) | no |
| `src/core/genesis/origin.ts` | Reserved Origin ids (disabled) | no |
| `src/core/traits.ts` | Version-independent trait view used by the rules | no |
| `src/core/fingerprint.ts` | SHA-256 DNA fingerprint | no |
| `src/core/codex.ts` | Local Discovery Codex state | no |
| `src/economy/lifecoins.ts` | Future local reward ledger (disabled) | no |
| `src/render/v2/*` | Renderer v2: body plans, look, bodies, faces, parts, features, eggs | yes (drawing) |
| `src/render/CreatureArt.tsx` | Picks renderer v1 or v2 for any creature | yes |
| `src/render/Habitat.tsx` | 12 habitat scenes with day/night and weather | yes |
| `src/ui/audio.ts` | Optional Web Audio effects and ambience | no |
| `src/codec/*` | Base64url, CRC-32, varints, deflate, binary format, validation, links, files | no |
| `src/storage/db.ts` | IndexedDB persistence with in-memory fallback | no |
| `src/render/phenotype.ts` | DNA + stage + mutations + aspects → visual parameters | no |
| `src/render/CreatureSvg.tsx` | Draws a phenotype as layered SVG | yes |
| `src/share/*` | Captions, QR matrix, canvas cards, downloads, clipboard | no |
| `src/i18n/*` | Messages and locale helpers | provider only |
| `src/ui/*` | Screens, sheets, state controller | yes |

The core never imports from `ui`, `render`, `storage` or `share`. You can
build a command-line tool, a bot or a different front end on top of
`src/core` + `src/codec` alone.

## Principles

**Pure, deterministic rules.** Every game rule is a function of its inputs.
Randomness that must replay identically (mutations, breeding, decorative
details) uses `createRng(hashSeed(…))` with the genome seed, branch id and
event counter. Fresh entropy (new eggs, ids) comes from
`crypto.getRandomValues`.

**One validated format everywhere.** Links, `.linklife` files, backups *and*
IndexedDB records all use the same binary payload. Loading from any source
runs the same decoder and the same validation, so a corrupted local record is
treated exactly like a malicious link: skipped, reported, never half-loaded.

**Nothing is overwritten implicitly.** An arriving creature is compared with
the local collection (`relateArrival`). Adopting always creates a new branch;
the only replacing operation is an explicit "restore and replace" from a
backup.

**Time is local.** The simulation advances in whole minutes from `updatedAt`
to the device clock. Neglect only worsens stats for 24 h, health has a floor,
and a clock that goes backwards is ignored. Values are clearly labelled as
unverified.

**Two renderers, both forever.** Genome v1 creatures are drawn by the frozen
renderer v1 (`src/render/CreatureSvg.tsx` + `phenotype.ts`); golden tests in
`tests/unit/legacy-compat.test.ts` prove their SVG is byte-identical to
v1.0. Genome v2 creatures are drawn by renderer v2 (`src/render/v2`).
`CreatureArt` chooses.

**Rendering is derived.** `computePhenotype` is the single source of the
creature's look. The SVG component only draws the phenotype; colours are SVG
attributes so exported cards match the live view. CSS adds motion only
(transform/opacity), and `data-motion="reduced"` / `data-perf="lite"` turn
motion and particles off.

## State flow in the UI

`src/ui/game.ts` contains a small controller (`Game`) that holds the app
state, calls core functions, persists through `Store`, and exposes the state
to React with `useSyncExternalStore`. Components call methods such as
`game.act('feed')`, `game.share(note)`, `game.adoptArrival()`.

A 10-second interval calls `game.tick()` while the page is visible; changes
are persisted at most once per simulated minute, plus immediately on actions
and when the page is hidden.

## Screens and navigation (v1.2 overlay)

`src/ui/App.tsx` renders a fixed top bar (brand, active creature with family
and rarity badge, sound toggle, menu), the current screen and a fixed bottom
navigation with five destinations. Screens switch through `NavContext`
(`useNav()` in `src/ui/context.ts`); there is no router because the URL
fragment belongs to creature links.

| Screen | File |
|---|---|
| Home — creature stage, status panel, floating care dock | `views/HomeView.tsx` |
| Sanctuary | `views/SanctuaryView.tsx` |
| Codex (bestiary) | `views/CodexView.tsx` |
| Lineage — family tree and journey | `views/LineageView.tsx` |
| Share — collectible card, link, QR, exports | `views/ShareView.tsx` |
| Profile (from the top bar or menu) | `views/ProfileView.tsx` |
| Achievements, Settings (menu) | `views/AchievementsView.tsx`, `views/SettingsView.tsx` |

Styles are layered: `base.css` → `creature.css` → `components.css` →
`genesis.css` → `overlay.css` (the v1.2 look: glass panels, rarity colour
tokens `--rc`, fixed bars, transitions; all motion respects reduced motion).
The PNG collectible card is drawn on a canvas by `renderCollectibleCard` in
`src/share/card.ts` and mirrors the on-screen `CollectibleCard`.

## Offline & deployment

`vite.config.ts` contains two small build plugins:

* `linklife-csp` injects a strict Content-Security-Policy meta tag.
* `linklife-service-worker` writes `sw.js` from `src/sw-template.js` with the
  exact list of emitted files and a content hash as cache version.

All asset paths are relative (`base: './'`), so the same build runs at a
domain root or under a GitHub Pages repository path.

## Tests

* `tests/unit` (Vitest, Node): genetics, rendering determinism, simulation,
  evolution, mutations, breeding, lineage, codec, links, files, storage
  (with `fake-indexeddb`), i18n.
* `e2e` (Playwright, desktop + mobile Chromium) against the production build:
  full share/adopt flow across isolated browser contexts, invalid links,
  offline mode, layout, language, backup/restore.
