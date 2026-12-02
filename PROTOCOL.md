# LINKLIFE Data Format — Protocol v2

This document specifies how a LINKLIFE creature is stored inside a link, in a
`.linklife` file and in a backup. It is the contract for anyone who wants to
build a compatible application. The reference implementation is in
[`src/codec`](src/codec) and the gameplay semantics are in [`src/core`](src/core).

All multi-byte integers are **little-endian**. Strings are **UTF-8**.

---

## 1. Links

```
https://<host>/<path>/#life=<payload>
```

* The payload lives in the URL **fragment**. Browsers never send the fragment
  to a web server, so hosting LINKLIFE on a static host leaks nothing to it.
* `payload` = URL-safe Base64 (RFC 4648 §5, alphabet `A–Z a–z 0–9 - _`), **no
  padding**. Decoders must reject any other character and non-zero trailing
  bits (non-canonical encodings).
* Other `key=value` pairs may share the fragment, separated by `&`
  (`#foo=1&life=…`). Only `life` is defined.

### Size budget

| Limit | Value | Meaning |
|---|---|---|
| `LINK_TARGET_CHARS` | 1 500 | Encoders trim the oldest journey entries (keeping the first one) until the payload fits. |
| `LINK_MAX_CHARS` | 4 000 | Above this an encoder offers a `.linklife` file instead of a link. |
| `LINK_INPUT_MAX_CHARS` | 12 000 | Decoders reject longer payloads before decoding. |
| `MAX_BODY_BYTES` | 65 536 | Decoders abort decompression beyond this many bytes. |

A typical fully grown creature with mutations and several journey notes is
~350–500 characters (measured in the test suite and on real links).

---

## 2. Packed form

```
offset  size  field
0       1     format version   (currently 2; 1 is still accepted)
1       1     flags            bit 0 = body is deflate-raw (RFC 1951) compressed; other bits must be 0
2       …     body             (compressed or not)
```

Encoders compress with `deflate-raw` and keep the compressed body only when it
is smaller. Decoders inflate with a hard output limit (`MAX_BODY_BYTES`).

## 3. Body

The (decompressed) body is a sequence of fields followed by a CRC-32 (IEEE,
same polynomial as zlib) over **all preceding body bytes**:

```
body = content || u32 crc32(content)
```

The CRC detects accidental corruption (truncated copy/paste, bit flips). It is
**not** a security mechanism — anyone can recompute it.

### Primitive types

| Type | Encoding |
|---|---|
| `u8`, `u16`, `u32` | fixed width, little-endian |
| `varint` | unsigned LEB128, at most 6 bytes, value ≤ 2³⁵ |
| `id` | 8 raw bytes, shown as 16 lowercase hex chars; all-zero = "none" |
| `str(max)` | `varint` byte length + UTF-8 bytes; invalid UTF-8 is rejected; `max` is in code points |

### Field order

| # | Field | Type | Notes |
|---|---|---|---|
| 1 | rendererVersion | `u8` | Renderer that last wrote the creature (currently 1). Informational. |
| 2 | snapshotId | `id` | Random id of this shared snapshot, or zero. |
| 3 | name | `str(24)` | Empty only while an egg. |
| 4 | genome.seed | `u32` | Seed for decorative details (spot placement…). |
| 5 | alleleCount | `u8` | Must equal 36 (18 loci × 2). |
| 6 | alleles | `u8 × alleleCount` | See §5. |
| 7 | stage | `u8` | 0 egg, 1 newborn, 2 juvenile, 3 adult, 4 ascended, 5 celestial |
| 8 | bornAt | `varint` | Unix seconds (device clock). |
| 9 | hatchedAt | `varint` | 0 while an egg. |
| 10 | updatedAt | `varint` | Time of the last simulation step. |
| 11 | ageMinutes | `varint` | Accumulated age. |
| 12 | stats | `u16 × 4` | health, hunger, happiness, energy in hundredths (0–10000). |
| 13 | xp | `varint` | ≤ 10 000 000 |
| 14 | flags | `u8` | bit 0 = sleeping. Other values are invalid. |
| 15 | counters | `varint × 5` | Lifetime actions in order feed, play, sleep, train, pet. |
| 16 | periodCounters | `varint × 5` | **v2 only.** Actions since the last evolution. |
| 17 | eventCounter | `varint` | Advances the deterministic gameplay RNG. |
| 18 | aspects | `u8` count + `u8 × count` | One aspect per evolution (see §6). |
| 19 | mutations | `u8` count + count × (`u8` id, `u8` stage, `varint` at) | ≤ 8. |
| 20 | lineageId | `id` | |
| 21 | branchId | `id` | |
| 22 | parentSnapshotId | `id` | zero = original timeline |
| 23 | branchDepth | `varint` | |
| 24 | generation | `varint` | ≥ 1 |
| 25 | journeyCount | `varint` | |
| 26 | ancestors | `u8` count + count × (`u8` slot, `id` lineageId, `str(24)` name, `u8` family, `varint` generation) | **v2 only.** ≤ 6. |
| 27 | journeyTotal | `varint` | Entries ever written (≥ entries present). |
| 28 | journey | `u8` count + count × entry | ≤ 32. |

Journey entry:

| Field | Type | Notes |
|---|---|---|
| at | `varint` | Unix seconds |
| event | `u8` | index into: birth, hatch, evolution, mutation, handoff, offspring, companion, milestone, note |
| stage | `u8` | stage at the time |
| nickname | `str(24)` | optional |
| country | `str(2)` | `""` or an ISO 3166-1 alpha-2 code chosen by a user |
| message | `str(80)` | **v2 only.** optional |

There must be **no bytes** between the journey and the CRC.

### Version history and migration

| Version | Status | Differences |
|---|---|---|
| 1 | read-only | Pre-release draft format used during initial development: no `periodCounters`, no `ancestors`, no journey `message`. |
| 2 | current | Adds the three fields above. |

A v1 payload is migrated by filling `periodCounters` with zeros, `ancestors`
with an empty list and every journey `message` with `""`. Unknown future
versions must be rejected, not guessed.

---

## 4. Validation rules

A decoder must reject (and never partially load) a creature that violates any
of these rules. The reference is [`src/codec/validate.ts`](src/codec/validate.ts).

* stage ∈ 0..5; `hatchedAt = 0 ⇔ stage = 0`; `hatchedAt ≥ bornAt` after hatching.
* Name non-empty after hatching. All texts must already be **sanitised**: NFC,
  no C0/C1 control characters, no zero-width or bidi-override characters, no
  leading/trailing or repeated whitespace, within the length limit.
* Every allele 0..255; exactly 36 alleles.
* Stats within 0..100; `xp ≥ STAGE_XP[stage]` with `STAGE_XP = [0, 0, 60, 250, 700, 1600]`.
* An egg cannot be sleeping. `periodCounters[a] ≤ counters[a]`.
* `aspects.length = max(0, stage − 1)`, each aspect < 6.
* Mutation ids exist, are unique and respect exclusions (`giant` ✕ `tiny`).
* Ids are 16 hex chars; `generation ≥ 1`; ancestors only when `generation > 1`;
  ancestor slots unique in 0..5; ancestor family < 6.
* `journey.length ≤ 32`, `journeyTotal ≥ journey.length`, countries valid.

Rendering texts from a creature must always go through text nodes (never
`innerHTML`). LINKLIFE never evaluates anything from a payload.

---

## 5. Genome

18 loci, each with two alleles `a`, `b` (bytes). **The locus order is part of
the format; new loci may only be appended.**

| # | Locus | Kind | Variants (index: id, dominance, rarity points) |
|---|---|---|---|
| 0 | family | categorical | 0 lunar 3/0 · 1 forest 3/0 · 2 ember 3/0 · 3 ocean 3/0 · 4 crystal 1/2 · 5 void 1/3 |
| 1 | bodyShape | categorical | round 3/0 · pear 3/0 · tall 2/0 · wide 2/0 · droplet 1/1 · soft-square 1/1 |
| 2 | size | numeric | |
| 3 | primaryHue | numeric | position inside the family hue range |
| 4 | secondaryHue | numeric | |
| 5 | tone | numeric | saturation/lightness position |
| 6 | eyeShape | categorical | round 3/0 · oval 3/0 · sleepy 2/0 · button 2/0 · sparkle 1/1 · slit 1/1 |
| 7 | eyeHue | numeric | full hue circle |
| 8 | ears | categorical | none 2/0 · cat 3/0 · round 3/0 · long 2/0 · fin 1/1 · leaf 1/1 · feather 1/2 |
| 9 | horns | categorical | none 3/0 · nub 2/0 · curved 1/1 · antler 1/1 · unicorn 0/2 · crystal 0/3 |
| 10 | wings | categorical | none 3/0 · feathered 1/1 · bat 1/1 · fairy 1/1 · fin 1/1 · ethereal 0/3 |
| 11 | tail | categorical | none 2/0 · curl 3/0 · fluffy 3/0 · flame 1/1 · fish 1/1 · wisp 0/2 |
| 12 | pattern | categorical | none 3/0 · spots 2/0 · stripes 2/0 · belly 3/0 · stars 1/1 · bands 1/1 · rings 0/2 |
| 13 | glow | categorical | none 3/0 · soft 2/0 · pulse 1/1 · aura 1/1 · neon 0/2 |
| 14 | personality | categorical | curious · shy · playful · loyal · brave · lazy · chaotic · calm · mysterious (all 1/0) |
| 15 | temperament | numeric | gentle → fiery |
| 16 | activity | numeric | |
| 17 | mutationRate | numeric | |

**Expression.** Categorical: each allele selects variant `byte mod n`. The
variant with the higher dominance is expressed; on a tie, the allele with the
larger *byte* wins (so the same pair always expresses the same way). Numeric:
`(a + b) / 510` (co-dominant), a value in 0..1.

**Breeding** takes one allele per locus from each parent (parents are ordered
by `lineageId + branchId` so the result is symmetric), with a small chance of
a point mutation per allele. The full algorithm is
[`src/core/breeding.ts`](src/core/breeding.ts); `breed(a, b, seed, now)` is pure.

## 6. Other enumerations

* **Aspects** (index): 0 harmony, 1 vigor, 2 zephyr, 3 dream, 4 valor, 5 bond.
* **Mutations** (index · key · tier · min stage): 0 starlit-eyes U1 · 1 twin-tail U2 ·
  2 crystal-growth R2 · 3 aurora-coat R1 · 4 third-eye R3 · 5 halo E3 ·
  6 prismatic E3 · 7 shadow-echo E3 · 8 starform L3 · 9 cosmic-heart L4 ·
  10 celestial-crown M4 · 11 inverted R1 · 12 giant U2 · 13 tiny U1 ·
  14 stardust-freckles U1. A mutation whose `stage` field is above the
  creature's stage is *dormant* (inherited, not yet visible).
* **Rarity** is derived, never stored: sum of expressed variant points + mutation
  points (uncommon 2, rare 4, epic 7, legendary 12, mythic 22), thresholds
  common 0, uncommon 2, rare 5, epic 10, legendary 18, mythic 30.

## 7. Lineage semantics (Parallel Timelines)

* `lineageId` identifies a creature across all copies.
* A shared link carries a fresh random `snapshotId`. Whoever **adopts** it
  creates a new `branchId`, sets `parentSnapshotId = snapshotId`, and
  increments `branchDepth` and `journeyCount`.
* `generation` is biological (breeding) and unrelated to sharing.
* No implementation can know about copies it has never seen. Compatible apps
  must not claim to find, count or synchronise other copies.

## 8. `.linklife` files

UTF-8 JSON. The `payload` is the same packed, Base64url-encoded form as in a
link, but **without journey trimming**.

```json
{ "format": "linklife", "kind": "creature", "version": 1,
  "exportedAt": "2026-12-02T10:00:00.000Z", "payload": "Ag…" }
```

Backup:

```json
{ "format": "linklife", "kind": "backup", "version": 1, "exportedAt": "…",
  "activeId": "0123456789abcdef",
  "creatures": [ { "payload": "Ag…", "favorite": true } ],
  "achievements": { "first-life": 1800000000 },
  "settings": { "language": "en", "nickname": "", "country": "" } }
```

Limits: creature file ≤ 256 KiB, backup ≤ 16 MiB and ≤ 2 000 creatures.
Invalid backup entries are skipped and counted, never half-loaded. Unknown
achievement keys and invalid settings are dropped.
