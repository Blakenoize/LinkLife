# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.2.0] — 2026-12-02 — Overlay

### Changed
- **New mobile-game interface**: compact fixed top bar (brand, active
  creature, family, rarity badge, sound toggle, menu) and a fixed bottom
  navigation — Home, Sanctuary, Codex, Lineage, Share. Profile,
  Achievements and Settings moved into the menu.
- **Home**: large creature stage with habitat, lighting and a nameplate;
  status panel with icons and animated bars (health, hunger, happiness,
  energy, evolution); a floating care dock with big tap targets and
  pressed states.
- **Share** is now its own screen: collectible card preview, link pill,
  embedded QR code and an export grid.
- **Creature profile**: large portrait, personality, age, favourite
  activity, rarity, DNA fingerprint, mutations and lineage summary.
- **Lineage** screen (family tree and journey), **Sanctuary** cards with
  rarity colour coding, active and favourite markers, **Codex** as a
  numbered bestiary with a progress bar.
- **Collectible card PNG** (1080 × 1512) with foil frame, portrait, stats,
  fingerprint and LINKLIFE branding.
- Screen transitions and tap feedback; all motion respects reduced motion.

No game rules, link formats or saves changed.

## [1.1.0] — 2026-12-02 — Genesis

### Added
- **Genome v2 (Genesis)** for all new eggs: 20 loci with dominant/recessive
  alleles and family compatibility rules. Variant counts (all drawn by
  renderer v2, verified by tests): 12 families, 24 body shapes (2 per family),
  32 eye shapes (8 forms × 4 pupils), 32 eye colours, 24 ears, 32 horns,
  24 wings, 24 tails, 48 patterns, 128 palettes, 24 auras, 20 personalities,
  8 signature behaviours, favourite-activity gene, evolution-path affinity.
- **Six new families**: Cyber Familiar, Divine Spirit, Infernal Beast,
  Frost Soul, Ancient Beast, Alien Entity — each with its own anatomy,
  palette, textures, particles, movement, habitat, lore and personality
  tendencies.
- **Renderer v2**: 24 distinct body plans (floating spirits, quadrupeds,
  bipeds, machines, ghosts, swimmers, gems…), stage-dependent anatomy,
  lighting (gradients, ambient occlusion, rim light, highlights), fur,
  scales, feathers, facets, mechanical panels, glowing veins.
- **Birth rarity** for ordinary eggs: one unbiased crypto draw over
  100 000 000 equally likely outcomes (65 % / 25 % / 8 % / 1.8 % / 0.19 % /
  0.009999 % / 0.000001 %). Origin is reserved and assigned to Mythic until
  activated. Documented PRNG: LL-PRNG-2 (splitmix32 + sfc32, rejection sampling).
- **Five rarity views**: birth, genetic, mutation, evolution and collector rating.
- **100 mutations** with visual or gameplay effects, exclusivity groups and
  family rules; care can only roll once per hour of life (no click-farming).
- **36 evolution paths** (3 per family), chosen at the adult evolution from
  genes, care and chance, with path-specific features.
- **Hatching sequence**: shaking egg, glowing cracks, flying shell pieces,
  rarity-tinted burst, reveal, naming.
- **Habitats** for all 12 families with day/night (device clock), weather,
  ambient motion and mood reactions.
- **Discovery Codex** with families, species, evolutions, mutations,
  personalities and rarities; silhouettes for undiscovered entries; search,
  filter, family profiles. Local only.
- **DNA fingerprint** (SHA-256 of the canonical DNA) shown next to the
  creature ID and timeline.
- **Sharing**: fingerprint and website on cards, vertical 1080 × 1920 story
  card, animated clip export where MediaRecorder is supported, arrival portal.
- Optional synthesised sound (Web Audio), off by default.
- LifeCoins and Origin 100 architecture prepared but **disabled**.
- Netlify configuration (`netlify.toml`, `public/_headers`).

### Compatibility
- Legacy (v1.0) creatures keep their genome, look (renderer v1, frozen and
  covered by golden tests), mutation pool and behaviour. Their links are still
  written in format v2, byte-identical to v1.0, so older app versions can
  open them.
- New creatures use format v3. Breeding legacy × Genesis produces Genesis
  offspring (legacy alleles are translated one by one).

### Not yet reached / limitations
- No voluntary visual upgrade for legacy creatures yet: they keep their v1 look.
- Hatching animations differ by birth rarity in intensity, colour and timing,
  not in fully separate choreographies.
- Ambient sound is simple synthesised noise and tones.
- Origin creatures do not exist yet (by design).
- Firefox and WebKit run in CI only; locally only Chromium was available.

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
