# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] — 2026-12-02

First public version.

### Added
- Procedural DNA with 18 loci, dominant/recessive alleles and six families
  (Lunar Spirit, Forest Guardian, Ember Soul, Ocean Wanderer, Crystal Being,
  Void Phantom).
- Modular procedural SVG renderer (renderer v1) with state-based animations
  and reduced-motion support.
- Care actions (feed, play, sleep, train, pet), personalities, moods and a
  time simulation that continues while the app is closed — creatures never die.
- Six evolution stages shaped by care (aspects) and 15 mutations, transparent
  rarity from Common to Mythic.
- Link system: the complete creature in the URL fragment (binary format v2
  with CRC-32, deflate-raw compression, strict validation, v1 migration,
  journey trimming to a size budget).
- Parallel Timelines with lineage, branch and snapshot ids.
- Journey timeline with optional nickname, chosen country and message.
- Breeding with recombination, inheritance, dormant mutations and a family tree.
- Sanctuary: multiple creatures, favourites, sorting, import, export,
  backups and restore, confirmed release.
- Sharing: Web Share API, copy, QR codes, PNG creature/journey/evolution cards,
  captions and `.linklife` files.
- Local achievements (12), English and German UI.
- Offline-capable PWA with a build-time service worker and strict CSP.
- Unit tests (Vitest) and end-to-end tests (Playwright, desktop and mobile).
- GitHub Actions for CI and GitHub Pages deployment.
