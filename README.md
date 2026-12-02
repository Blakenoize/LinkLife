<p align="center">
  <img src="public/icons/icon.svg" width="96" height="96" alt="LINKLIFE logo" />
</p>

<h1 align="center">LINKLIFE</h1>

<p align="center"><strong>The creature that lives in a link.</strong></p>

<p align="center">
  One creature. One link. Endless possibilities.
</p>

---

LINKLIFE is a new kind of digital pet. You hatch a mysterious egg, name the
creature inside, care for it and watch it evolve — and when you're ready, you
send it on. **The whole creature lives inside an ordinary link**: its DNA,
stats, mutations, family tree and travel journal are compressed into the URL.
Whoever opens the link continues its story.

There is no server, no database, no account, no tracking. The internet itself
is the creature's habitat.

<p align="center">
  <img src="docs/screenshots/creature.png" width="230" alt="A celestial Ember Soul with fairy wings, a halo and crystal growths" />
  &nbsp;
  <img src="docs/screenshots/arrival.png" width="230" alt="A creature arriving through a link" />
  &nbsp;
  <img src="docs/screenshots/share.png" width="230" alt="The share sheet with link and QR code" />
</p>

<p align="center">
  <img src="docs/screenshots/sanctuary.png" width="720" alt="The Sanctuary on desktop" />
</p>

<details>
<summary>More screenshots</summary>
<p align="center">
  <img src="docs/screenshots/egg.png" width="200" alt="A mysterious egg" />
  <img src="docs/screenshots/evolution.png" width="200" alt="An evolution with a rare mutation" />
  <img src="docs/screenshots/dna.png" width="200" alt="DNA view with hidden alleles and rarity breakdown" />
  <img src="docs/screenshots/journey.png" width="200" alt="Journey timeline" />
</p>
</details>

All screenshots are real renderings of the app (procedurally drawn creatures,
no pre-made images).

## Live demo

Once GitHub Pages is enabled for this repository (see
[Deployment](#deployment)), the game is published at
**https://blakenoize.github.io/LinkLife/**.

## Features

- **Procedural DNA** — 18 genes with two alleles each, dominant and recessive
  traits: body shape and size, colours, eyes, ears, horns, wings, tail,
  pattern, glow, personality, temperament, activity and mutation tendency.
- **Six families** — Lunar Spirit, Forest Guardian, Ember Soul, Ocean
  Wanderer, Crystal Being and the rare Void Phantom, each with its own palette,
  marks and particles.
- **Procedural SVG rendering** — identical DNA always draws the identical
  creature (per renderer version). No image assets.
- **Living creatures** — breathing, blinking, floating, sleeping, reacting to
  food, play, training and petting; personalities change animation, favourite
  activities, energy use and mutation tendency.
- **Evolution** — Egg → Newborn → Juvenile → Adult → Ascended → Celestial.
  The care you give decides *how* it evolves (wings from play, horns from
  training, inner glow from closeness, …).
- **15 mutations** and a transparent rarity score from Common to Mythic —
  no loot boxes, no real money, no waiting walls.
- **Time keeps flowing** while the app is closed, computed locally when you
  return. Creatures never die; neglect stops worsening after a day.
- **The link system** — the complete creature in `#life=…`, validated,
  versioned and usually only ~400 characters long.
- **Parallel Timelines** — a link is a copy. Everyone who adopts it starts a
  new branch of the same lineage. LINKLIFE turns that into a mechanic instead
  of pretending to prevent it.
- **Journey** — an opt-in travel log: nickname, a country *you choose*, a short
  message, the moment. Never automatic location.
- **Breeding** — combine two adults (from your Sanctuary or from a link) into
  an egg with real recombination, dormant inherited mutations and a family tree.
- **Sanctuary** — keep many creatures, favourites, sorting, import/export,
  full backups and restore.
- **Sharing** — Web Share, copy, QR codes, PNG creature/evolution/journey
  cards, captions, `.linklife` files.
- **Local achievements** — clearly labelled as local and unverified.
- **English and German**, keyboard accessible, screen-reader labels,
  reduced-motion support, installable PWA that works offline.

## How the link system works

```
https://blakenoize.github.io/LinkLife/#life=AgFjbA1Z-2bG_aMcn…
                                       └─ the creature ─────┘
```

1. The creature is serialised into a compact, versioned **binary format**
   (varints, 36 allele bytes, journey entries, lineage ids, CRC-32).
2. It is compressed with **deflate-raw** (native Compression Streams API).
3. It is encoded as **URL-safe Base64** and placed after `#life=`.

The part after `#` is never sent to any web server. When a link is opened the
app checks the input size, decodes strictly, inflates with a hard output limit,
verifies the checksum, checks the format version (migrating v1), validates
every field, reconstructs and renders the creature, restores its history and
offers to **adopt** it — as a new timeline that never overwrites anything.

If a creature's history grows too large for a reliable link, the oldest journey
entries are left out of the link (the very first one is kept), and the full
history can always be shared as a `.linklife` file.

The format is documented in [PROTOCOL.md](PROTOCOL.md) so other developers can
build compatible apps.

## Privacy

- Everything is computed and stored on your device (IndexedDB).
- No accounts, no analytics, no trackers, no ads, no third-party requests,
  no external fonts. A strict Content-Security-Policy enforces `'self'` only.
- Your location is never detected. Countries in the journey are chosen by hand.
- **Anyone who has a link can read everything in it** — name, DNA, stats and
  journey notes. The app reminds you before you share. Don't write private
  information into a creature.

## Technical limitations

- **No verification.** Ages, stats and achievements depend on the device clock
  and local storage. They can be edited by anyone with developer tools and are
  never presented as globally verified.
- **No global view.** LINKLIFE cannot find, count or synchronise copies of a
  creature on other devices. Each device only knows the timelines it has seen.
- **Browser storage can be cleared** by the user or the browser. Use backups.
  Some private browsing modes block IndexedDB; LINKLIFE then warns and keeps
  data only for the session.
- **Link length.** Most chat apps handle the typical ~400–1 500 character
  links fine; some platforms shorten or break very long URLs. QR codes are only
  offered for links up to 1 400 characters.
- Requires a current browser with the Compression Streams API (Chrome/Edge 80+,
  Firefox 113+, Safari 16.4+).

## Getting started

Requirements: Node.js 20.19+ (22 recommended).

```bash
git clone https://github.com/Blakenoize/LinkLife.git
cd LinkLife
npm ci
npm run dev        # http://localhost:5173
```

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | TypeScript (strict) |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npm run build` | Production build into `dist/` (with service worker and CSP) |
| `npm run preview` | Serve the production build |
| `npm run check` | All of the above except preview |
| `npm run e2e` | Playwright end-to-end tests (desktop + mobile Chromium) against the production build |

Before the first E2E run: `npx playwright install chromium`.

## Architecture

```
src/
  core/      pure game rules — genetics, evolution, mutation, personality,
             simulation, lineage, breeding, achievements (no React)
  codec/     binary format, Base64url, CRC-32, compression, validation, links, files
  storage/   IndexedDB persistence (same validated format)
  render/    DNA → phenotype → procedural SVG
  share/     captions, QR codes, PNG cards, downloads
  i18n/      English + German
  ui/        React screens, sheets and the state controller
tests/unit/  Vitest
e2e/         Playwright
```

Details: [ARCHITECTURE.md](ARCHITECTURE.md) · Data format:
[PROTOCOL.md](PROTOCOL.md).

Tech: TypeScript (strict), React, Vite, procedural SVG, IndexedDB, Web Crypto,
Compression Streams, Vitest, Playwright, GitHub Actions. The only runtime
dependencies are `react`, `react-dom` and `qrcode-generator`.

## Deployment

The workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
builds and publishes the app to GitHub Pages on every push to `main`.
The repository owner has to enable it **once**:

1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually under **Actions → Deploy to GitHub Pages → Run workflow**).

The build uses relative asset paths, so it works under any repository path
(`https://<user>.github.io/<repo>/`) or a custom domain without configuration.
No secrets or API keys are needed.

### Netlify (or any static host)

The same build runs at a site root. Two options:

- **Drag & drop:** run `npm run build`, zip the *contents* of `dist/` (or use a
  `LinkLife.zip` release asset) and drop it into Netlify's manual deploy area.
- **Git deploy:** connect the repository; [`netlify.toml`](netlify.toml) sets the
  build command (`npm ci && npm run build`) and the publish directory (`dist`).

[`public/_headers`](public/_headers) adds the Content-Security-Policy and other
security headers, long-term caching for hashed assets and `no-cache` for the
page and the service worker. No functions, redirects or environment variables
are needed — links use the URL fragment, which never reaches the server.

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs typecheck, lint,
unit tests, the production build and the Playwright suite on every push and
pull request.

## Roadmap

Ideas that fit the no-server principles:

- More families, body parts and mutations (with a new renderer version)
- Seasonal and day/night moods based on the local clock
- More languages
- Animated GIF/WebM evolution clips generated on-device
- Optional sounds with a mute-by-default setting
- An embeddable read-only viewer for blogs and wikis

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md), our
[Code of Conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).
AI agents: read [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE) © 2026 Blakenoize
