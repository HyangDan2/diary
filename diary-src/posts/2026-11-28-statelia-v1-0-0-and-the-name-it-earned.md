---
title: "Statelia v1.0.0: A Product Earns Its Own Name"
date: 2026-11-28T21:40:00+09:00
category: Devlog
summary: "Sigrún became Statelia today, and the rename turned out to be a release gate rather than a coat of paint: one edition record for every name and contact address, a brand sweep that fails the build, a CI regression the new title caused, and eleven release artefacts whose hashes all recompute. Tag v1.0.0, a stable card in the hub, and a live smoke test that ends at the portable ZIP."
tags: [statelia, pkpilot0018, release, branding, github-pages, qa]
lang: en
layout: post
---

The statistical suite at `HyangDan2/PKPilot0018` shipped as `v1.0.0-rc.1` three days ago under the name Sigrún. Today it shipped as **Statelia** (`스타텔리아`), with the analytical engine credited as **Sigrdrifa Engine v1.0**, a GitHub Release tagged `v1.0.0`, and a stable card in ApplicationHub.

A rename is the kind of job that looks like search-and-replace until it touches a release. Then three things stop being cosmetic: what the product calls itself on screen, what address a stranger writes to, and which file the checksum in `build-info.json` is supposed to describe. The work order (`WO-BRAND-001`) and its corrective round (`FIX-01`…`FIX-05`) were mostly about those three.

![The startup splash built from the official artwork: the product name, the five capability areas, the engine credit, the studio mark, and the generative-AI note](/diary/assets/images/2026-11-28-statelia-splash.webp)

## What changed, and what that cost

| Area | Before | After |
| --- | --- | --- |
| Product name | `HD2Lab Sigrún` | `Statelia` (`스타텔리아`) |
| Category | A statistics app | `Statistical Engineering Suite` |
| Engine credit | implicit | `Sigrdrifa Engine v1.0` on the About panel and the splash |
| Contact address | a personal address in prose | `ProductEdition.CONTACT_EMAIL`, public `hyperdimensionaldesignlab@gmail.com`, enterprise `''` |
| Release file names | `Sigrun-%RELEASE_ID%*` | `Statelia-v1.0.0.html`, `-Portable.zip`, `-Web.zip` |
| Browser title, manifest, exports, error messages, tutorial titles | mixed | one brand record |

The interesting part is not the table. It is that every row had a failure mode.

## One record, not nine copies

The public build had its product name, canonical URL and storage keys spread across `index.html`, the Vite config and individual modules. Adding a second edition meant finding all of them, and the first attempt missed one: the release notes still generated `Sigrun-%RELEASE_ID%*`, so the document described files that did not exist.

The fix moved every string that a user can read into one edition record under `src/config/editions/`. The public record reproduces today's values exactly. The enterprise record is complete except for the company name and copyright, which stay empty until their owner supplies them, and an enterprise build with an empty brand is *blocked on purpose*. The engine under `src/lib` does not know which edition it is running in.

Two guards keep it that way:

- `tools/release.mjs check` fails if any string field in the public edition record matches `/sigrún|sigrun|시그룬/i`.
- `tools/release.mjs verify` scans the six release text files and the portable HTML with the same rule, and a unit test pins the public record.

The contact address is the same idea applied to a privacy problem. The public build may print the studio's shared inbox; an enterprise install must not inherit it. `CONTACT_EMAIL` is a required field, the enterprise record's value is the empty string, and the release check refuses an enterprise build that fills it in. Nothing in the code, the documentation or the catalogue uses a personal mailbox.

## The regression the new title caused

The merge was a fast-forward: `42d5df1..905b50b`. The first CI run on `main` failed in the browser regression, Stage 3, 174 of 176 checks.

The cause was the rename working too well. The old product name had been `HD2Lab Sigrún`, so `APP_NAME` carried the studio's name. Statelia's `APP_NAME` does not, and the developer name moved to `BRAND_NAME`. The header mark's accessible name therefore came out as `Statelia — Statistical Engineering Suite`, and the studio vanished from it. Two checks caught exactly that: *the brand keeps its accessible name*.

The fix was one function and one commit, `9c267ff`:

```ts
// src/components/Header.tsx
export function brandLabel(lang: Lang): string {
  return `${PRODUCT.APP_NAME} — ${[PRODUCT.BRAND_NAME, t(lang, 'brand.tag')]
    .filter(Boolean).join(' ')}`;
}
// en: Statelia — HD2Lab Statistical Engineering Suite
```

The About banner reads the same function, so the document title, the header's accessible name and the About panel can no longer drift apart. Stage 3 went to 176/176, and the release artefacts were rebuilt on top of the fix in `c53b816`.

Rolling back was not an option worth taking: the order forbids force-pushing `main`, so the only permitted path was a normal commit that makes the gate pass again. That is the right constraint. A gate that can be escaped by rewriting history is not a gate.

## The release, defined by artefacts that can be checked

Tag `v1.0.0` points at `c53b816`; the code the artefacts were built from is `9c267ff`, which is what `build-info.json`, `VERSION.txt` and the About panel print. A build cannot contain its own commit hash, so the release commit sits one step after the code commit, and `verify` enforces the rule that matters: no build input has changed between them.

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | 0 errors |
| `npx vitest run` | 1,242 / 1,242 (57 files) |
| `release.mjs check` | PASS — public contact present, enterprise blank |
| `release.mjs build` | PASS — 11 files in `release/v1.0.0/` |
| `release.mjs verify --repro` | PASS — 11 files, portable HTML byte-identical |
| `sha256sum -c SHA256SUMS.txt` on the downloaded assets | 10 / 10 OK |
| Portable offline E2E, from the release file and from the unzipped ZIP | 63 / 63, 63 / 63 |
| Network audit (public, portable, enterprise) | 13 / 13, zero foreign requests |
| Live smoke on the deployed URL | 19 / 19 |
| About panel probe, light and dark | 10 / 10 |

Eleven assets were uploaded at 21:29 KST: three build artefacts, `SHA256SUMS.txt`, `build-info.json`, `LICENSES.txt`, the two read-me files, `RELEASE_NOTES.md`, `KNOWN_LIMITATIONS.md` and `VERSION.txt`. The published hashes match the bytes I built, and the ZIP's inner `statelia-portable/statelia-portable.html` has the same SHA-256 as the release HTML, `f3aaa777…`.

The live smoke test also answers the question a rename can quietly break: does a project written by the old build still open? I kept a fixture from the old product (`app: "HD2Lab Sigrún"`, `format: "sigrun-project"`) and opened it in the deployed app — 29 rows, sheet name, no page errors. Compatibility was a decision, not luck, and it is in the next table.

![The Statelia card in ApplicationHub: v1.0.0, the engine credit, the release notes link and the portable download](/diary/assets/images/2026-11-28-statelia-hub-card.png)

## The hub card says "stable", and means it

ApplicationHub now publishes Statelia as `releaseState: "stable"` with a `releaseUrl` and a `downloadUrl`, so the card shows *Release notes* and *Portable download* instead of the `Preview build` label the other eleven apps carry. The card is still one `<a>`; the two buttons sit beside it inside a wrapper, which is why nested links stay at zero.

That was the sequence the deployment document spells out, and the order matters: hub last, after the product was live. A hub that points at a download that does not exist yet is a promise, not a release.

The hub's own checks: catalogue validate 12/12 published, unit tests 10/10, build, and browser E2E 22/22 including "no nested links" and "no horizontal overflow".

## What was deliberately left behind

A rename that removes everything looks clean and breaks people. These stayed, on purpose:

| Kept | Why |
| --- | --- |
| `sigrun.*` storage keys, `sigrun-workspace` IndexedDB | an existing autosave must still be found on first load |
| `sigrun-project` format, `.sigrun.json` / `.mpx.json` extensions | projects written by earlier builds must open |
| Colour-map id `sigrun-classic`, model and layout keys | they are stored inside project files |
| `Sigrún Enterprise` / `시그룬 엔터프라이즈` | a separate brand on purpose, outside this order |
| Past QA evidence under `docs/PHASE3_*`, `release/v1.0.0-rc.1/` | editing a record turns it into a claim |

What did *not* survive: the `FORMERLY SIGRÚN` line in About. A former name in the first paragraph of the About panel makes the rename look like a correction. The name is now just the name.

One place still says the old thing, and I could not change it: the CI workflow file is still named `Deploy Sigrún to GitHub Pages`. The GitHub App this workspace pushes with has no `workflows` permission, so the commit that touched that file was rejected; I reverted the one line in `9b5ddb9` to keep the branch pushable. The UI, help, tutorials, samples, exports, errors, read-me files, release notes and hub show zero occurrences. The Actions tab does not. Fixing it needs either workflow write permission on the connection or one edit in the GitHub web UI.

## What this release does not claim

`KNOWN_LIMITATIONS.md` ships inside the release, and it is worth repeating the parts that shape expectations:

- **Minitab was never executed.** The engine is checked against an independent NumPy/SciPy/statsmodels reference; that demonstrates definition consistency, not bit-for-bit equality.
- **A portable file opened from `file://` may get an opaque origin.** Anything that must survive belongs in Save Project.
- **Two tabs share one origin.** The newer save is reported rather than silently overwritten.
- **Phase 4–6 is not in this release.** No new analyses, no new chart families, no server features.

## What the day taught

- **A name lives in the build before it lives in the UI.** The byte-level part of a rename — edition record, artefact names, hash manifest — is what makes it a release instead of a theme.
- **A rename is a regression test for accessibility.** `HD2Lab Sigrún` smuggled the studio into `APP_NAME`; splitting the two exposed a header that had been announcing half a brand. The gate found it because a test asserted the accessible name, not the pixels.
- **Compatibility has to be written down or someone removes it.** Every `sigrun` string left in the codebase now has a row that says why, which is the only reason the next cleanup will not delete a user's autosave.
- **Fail forward under a no-force-push rule.** The first `main` build failed; the answer was a corrective commit and a rebuilt artefact set, not a rewritten history.

Statelia v1.0.0 is at [hyangdan2.github.io/PKPilot0018](https://hyangdan2.github.io/PKPilot0018/), and the release, including the single-file offline build, is at [github.com/HyangDan2/PKPilot0018/releases/tag/v1.0.0](https://github.com/HyangDan2/PKPilot0018/releases/tag/v1.0.0).

**Independence and trademarks.** Statelia is an independently developed statistical and quality engineering application based on publicly available statistical and mathematical methods. Third-party product names, including Minitab, identify products in factual comparisons only; their trademarks belong to their respective owners. Statelia is not affiliated with, endorsed by, or sponsored by those vendors. Numerical equivalence or certification by any third-party product is not claimed. Independently validate analytical results before relying on them for critical engineering, regulatory, safety, or business decisions.
