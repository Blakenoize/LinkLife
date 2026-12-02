# Security Policy

## Threat model

LINKLIFE has no server. The attack surface is the data it **imports**:
`#life=` link fragments, `.linklife` files and backups, and its own
IndexedDB records. All of them are treated as untrusted and pass through the
same decoder:

* Input size limits before decoding (link payload, file size, entry count).
* Streaming decompression with a hard output limit (decompression bombs).
* Strict Base64url, strict UTF-8, bounds-checked binary reader, CRC-32 for
  accidental corruption, no trailing data allowed.
* Semantic validation of every field (ranges, ids, enums, consistency); a
  creature that fails is rejected as a whole and never overwrites local data.
* Texts are sanitised (control, zero-width and bidi-override characters
  removed) and only rendered as React text nodes.
* No `eval`, no dynamic code, no `innerHTML` with creature data.
* A strict Content-Security-Policy (`default-src 'self'`, no third parties).

## What LINKLIFE does **not** protect

* **Links are not secret.** Anyone who has a link can read and copy the
  creature, including its journey notes. The app says so before sharing.
* **Local data is not tamper-proof.** Stats, ages and achievements live on the
  device and can be edited by anyone with developer tools. The CRC is not a
  signature. LINKLIFE never presents these values as verified.
* **No exclusivity.** A shared link can be opened by many people. This is a
  game mechanic (Parallel Timelines), not a vulnerability.

## Reporting a vulnerability

Please report security issues **privately** using GitHub's
[private vulnerability reporting](https://github.com/Blakenoize/LinkLife/security/advisories/new) for this
repository rather than opening a public issue. Include a proof of concept
(for example a crafted link) and the browser you used.

We aim to acknowledge reports within a week. Fixes are released as normal
commits; credit is given unless you prefer otherwise.
