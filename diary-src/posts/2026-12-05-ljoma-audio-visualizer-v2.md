---
title: "LJÓMA: Seven Days, Four Visualizer Engines, and One Deletion"
date: 2026-12-05T22:05:00+09:00
category: Devlog
summary: "LJÓMA's first commit landed at 00:47 on November 29 and v2.4.1 was on GitHub Pages at 21:05 on December 5: 42 commits, three pull requests, and a visualizer rebuilt as geometry, then as WebGL2 shaders, then as the transparent After Effects-style overlay that replaced them a day later. 330 unit tests, eleven deployments, and a preview that matches the exported MP4 at SSIM 0.9889."
tags: [ljoma, pkpilot0021, devlog, visualizer, audio, ffmpeg, qa]
lang: en
layout: post
---

LJÓMA (`HyangDan2/PKPilot0021`) is a music visualization studio: a playlist goes in, a visualization video comes out. The preview renders in the page; an export hands the same project to a companion process on the same machine, which mixes and encodes with FFmpeg. Nothing is uploaded, and the original audio files are never modified.

The name is Icelandic for *to shine*. The first commit, `4439d55`, landed at 00:47 on November 29, 2026. The build now live on Pages, `13f550a` deploying `8233622`, went out at 21:05 on December 5. Seven days, 42 commits on `main`, three merged pull requests, and 330 unit tests.

What makes the week worth writing down is not the feature list. It is that the visualizer was replaced three times — nine fixed looks gave way to a geometric engine, that engine to a set of WebGL2 optical shaders that lived for a day, and those to a transparent overlay engine that borrowed the look of After Effects' Audio Spectrum — and every rebuild had to keep the projects people had already saved.

## The week in one table

| Stage | What it added | Recorded as | Tests |
| --- | --- | --- | ---: |
| Phase A · foundation | five-panel studio, real-audio FFT, scene engine, autosave, SONA pin | `4439d55` | 66 |
| Phase B · creative studio | keyframes, timeline edits, effects, eight templates | `b245f23` | — |
| Phase C · production engine | local companion, offline mix, FFmpeg encode and verify, YouTube package | `21f06e7` | — |
| Phase D · rc.1 | quality, security, packaging | `7d8ba06` | 146 |
| rc.2 | background video export, trim/rate/loop, schema v3 | `0d2d9ac` | 162 |
| Visualizer V2 | geometry × render style × motion style, dynamic colour | `6c284ea` | 196 |
| v1.0.0 final closure | theme toggle, phone shell, samples, one version string | `c1bcbfb` | 225 |
| V2.1 premium polish | PURE · SILK · PRISM · NOVA, hairline units, eight Classic presets re-authored | `7eb9941`, `ec829d7` | 234 → 235 |
| V2.1 correction | spectrum mapping, graphic-following bounds, fixed background (WO-06~08) | `d989ac0` | 266 |
| V2.3 | PC UX overhaul, modal IA, WebGL2 optical shaders | `e33dd62` | — |
| V2.4 | transparent AE Audio Spectrum engine, six AE presets, engine rewiring | `8f1fde5` (PR #1) | 297 |
| V2.4.1 · FIX-01~03 | AE WAVE on the shared engine, two-way resize, core/glow split | `ed2ca2d` (PR #2) | 320 |
| V2.4.1 · FIX-04~10 | playback lifecycle, touch, undo, typography, audio reliability | `fe0ebc2` (PR #3) | 330 |

The test numbers are the count each stage left behind, so they wobble where stages were reordered or merged — but the shape is right: 66 tests at the start, 330 now, and a large share of the growth sits in the visualizer's unit tests (`visualizer-v2.test.ts` alone holds 40, `visualizer-v21-correction.test.ts` 31, `visualizer-v24-correction.test.ts` 30, `visualizer-v241-hotfix.test.ts` 23).

## Phase A, and the controller that would not stay dead

Phase A built the five-panel studio, the scene model, the timeline and a real-audio visualizer: Hann-windowed radix-2 FFT into 72 log bands, with no random animation anywhere. It closed with 66 unit tests, 23 headless Chromium checks, and one small fix that describes the architecture better than the feature list does.

The fix is `d378039`. The effect that created the audio engine disposed it in its cleanup, which is correct until React StrictMode mounts the component twice in development: the second mount inherited a disposed engine. The repair was not to keep the engine in a ref and hope. It was to decide what the controller's lifetime is — the page, not the component — and to let the cleanup do only what can safely be undone: flush the autosave. A page-lifetime controller that the effect may call twice without consequence is a smaller idea to hold than a component that survives being unmounted.

## Nine presets became three axes

V2 replaced a menu of fixed looks with a small vocabulary. A layer that carries a `geometry` field is drawn by `drawVisualizerV2`; a layer without one is drawn by the Phase A renderer, byte for byte. That single condition is why a project saved before V2 still opens with the picture it had.

Above the geometry sit three independent axes, plus colour:

- **Geometry** — circular, elliptical, linear, mirror, ribbon, liquid, tunnel, and later two editorial shapes, sculpted arc and perspective plane.
- **Render style** — bar, rounded bar, block, dot, line, filled wave, then the V2.1 hairlines (fine bar, spike, thin wave) and the V2.2 glass blade.
- **Motion style** — SERENE, DREAMY, BOUNCY, GROOVY, POWERFUL, DRAMATIC, each a set of seven envelope and response parameters.
- **Colour** — thirteen palettes, three modes (single, spatial gradient, dynamic cycle), three custom stops.

Not every combination is legal, so the engine carries a support matrix (`RENDER_MATRIX`) and `clampRenderStyle` returns an unsupported choice to the geometry's first style instead of drawing nonsense. The QA harness renders the matrix as a sheet: 31 of 31 combinations, no missing cell.

The property that made the rest of the week possible is that motion is a pure function of `(bars, time, style, speed, intensity)`. No history, no random, no `Math.random()` hiding in a dust mote. The preview canvas and the offline renderer therefore draw the same picture at the same timestamp, and a unit test can prove it.

## V2.1: a hairline is a measurement, not a vibe

The first V2 pass was structurally right and visually loud: fat bars, filled ribbons with two or three echo copies, saturated ramps, a glow that behaved like a smear. V2.1 was the pass that turned "premium" into numbers.

| Decision | Value |
| --- | --- |
| Hairline width at 1080p | clamped to 0.75–3.4 px, butt caps |
| Row geometry | whole-pixel unit widths and starts (no half-pixel blur) |
| Ribbon | replaced by a bundle of 10–26 thin strands |
| Preview render scale | real device pixels, 1×–2×, ~4.2 MP ceiling |
| Glow | a soft halo pass plus a crisp core pass; halo lifts the palette toward white |
| Trail | 0.04–0.10, so `round(trail × 3)` echo passes is 0 for most presets |
| Classic ramp saturation | at most 0.4; every stop at least `#af` in value |

The eight Classic presets were not left alone. Soft Breathing moved from 96 thick strokes to 176 hairlines; Aurora Silk from a filled band to 10 silver strands; Idol Bounce from 64 × 33 px capsules to 140 × 4 px; City Groove to 128 warm hairlines; Bass Impact to 144 pale-copper spikes; Digital Beat to 128 pale-mint dots; Stardust to 120 ice grains; Cinematic Rise to 0.12-thickness silver rings. Four reference presets sit at the head of the Inspector — PURE (Circular · Fine Bar · Serene · Frost), SILK (Ribbon · Thin Wave · Dreamy · Silk), PRISM (Elliptical · Rounded Bar · Bouncy · Prism), NOVA (Circular · Spike · Dramatic · Nova) — with the eight Classic presets kept underneath.

The correction pass (`d989ac0`, WO-06~08) then fixed the three things the polish had exposed.

**The spectrum was mapped badly.** On a circular ring, raw FFT order gives the bass one sector and leaves the rest nearly still. A `spectrumMap` field now chooses the layout — raw, balanced, symmetric, repeated — without touching the FFT or the frame builder. Measured on a synthetic track, 224 units around the ring:

| Moment | Raw skew (max/mean) | Balanced skew | Raw active units | Balanced active units |
| --- | ---: | ---: | ---: | ---: |
| 3.4 s | 1.82 | **1.43** | 126 / 224 | **150 / 224** |
| 4.8 s | 1.56 | **1.21** | 199 / 224 | **213 / 224** |
| 6.1 s | 1.34 | **1.03** | 224 / 224 | 224 / 224 |

**The selection box was not the graphic.** A circular ring in a 1651 × 778 authoring box drew a circle 846 px across and left 403 px of empty margin inside the selection. `visualizerContentRect()` now computes the drawn extent from the config alone — no frame, no time, so handles do not jitter with the beat — and `contentHandlePoints()` puts the eight handles and the rotation grip on that outline. Resizing from a handle keeps the opposite edge of the graphic fixed; short-side-bound shapes scale uniformly; Shift keeps the aspect. Music peaks may stand 18% past the box instead of being flattened at its edge, and the extent includes that protrusion.

**The background was a layer like any other.** It is now created Fill + Centre + Locked, pinned beneath every layer whatever its z (renderer and hit-testing use the same order), and unlocking restores move, scale and rotation. A locked background is not selectable and shows no handles.

## The shaders that lasted one day

V2.3 (`e33dd62`) was a large PC pass — 44 px top bar, collapsible panels, a modal information architecture for the preset studio, templates, samples, effects and clip editor — and it shipped four WebGL2 optical shaders: OPAL FLUID, PRISM CAUSTICS, ECLIPSE CORONA and MONOLITH 01.

Within a day they were gone. `12a8084` fixed the first symptom, that the shaders were not transparent over a background. `f33c1dd` made the actual decision: remove the WebGL2 shader engine and the V2.2 top presets, and build a transparent Audio Spectrum renderer instead — a white-hot core, a multi-pass coloured glow, a pearl-dot rest baseline, and six presets (AE HORIZON, CENTER, RING, ECLIPSE, WAVE, NEEDLE) that never paint the background.

Deleting a renderer is easy. Deleting it without breaking saved work is the part that took a correction pass. V2.3 had written projects with shader ids that no longer existed, and `migrateProject` skipped schema repair for files already at schema 3 — so those files opened blank. `8f1fde5` (FIX-05) drops retired and unknown shader ids on load, keeps geometry, render style, palette, gradient stops, bar count, intensity and transform, chooses a fallback geometry when a file has a shader but no geometry, and repairs current-schema files too. `drawVisualizerV2` also ignores an unsupported id as a second line of defence.

## V2.4: the overlay has to ride the same engine

The first AE build looked right and was structurally wrong. It sampled the bar array on its own curve, ignored the layer's Motion Style and Spectrum Map, used one middle colour from the ramp, and applied Speed only to the wave preset. A renderer that looks good and bypasses the engine is a second engine, and the second engine is the one that drifts.

FIX-01 (`8f1fde5`) made the overlay a consumer: `frame.bars` → `modulateBars` → Spectrum Map → `aeUnitValues`. Intensity applies once, Speed moves the motion's time axis, Glow is a three-pass aura, Trail is an echo pass, and Dynamic Colour colours each unit. The Inspector hides the settings the AE path does not use, so the panel stops offering knobs that do nothing.

Ring geometry needed its own arithmetic. `mapSpectrumRing('repeated')` tiles the balanced field ping-pong around the circle, so the value on both sides of the seam is identical and there is no jump at twelve o'clock. Units are spaced by arc length rather than parameter, which removes the narrow-wide alternation on an ellipse. Protrusion follows a concentric copy of the ring instead of reaching for the layer box, which removes the blob that grew toward the wide side. The selection envelope comes from the same layout the renderer uses (`aeEnvelope`) at maximum amplitude, plus stroke, glow and sway, and `resizeTransformFromContent` solves the inverse of that size function with two or three Newton steps, because the old linear assumption missed by 11% on curved shapes.

## V2.4.1: the bugs that only appear at the end of the timeline

The last pull request is almost entirely lifecycle work, and its first bug is the best example of why.

**Every layer disappeared when the last track ended.** `layerActive()` used a half-open interval, `start <= t < end`, with open-ended layers treated as `end = duration`. The transport lands on exactly `t = duration` when the last sample ends. At that instant every open-ended layer — background, visualizer, title — fell outside its own range, and the stage was cleared. `clipAt` and `analysisAtTimeline` returned nothing at the same instant, so the visualizer fell to silence as well.

The fix evaluates the last instant as the last representable frame, analyses one microsecond inside it, and splits the policy in two: a preview that reaches the end rewinds to 00:00 and stops (`playbackPolicy.ts`), while an export walks `[0, duration)` and holds the final frame (`EXPORT_END_MODE = 'hold'`). Those are different promises and they now live in different constants, with a test that says so. The engine itself became an explicit state machine — `idle`, `loading`, `ready`, `playing`, `paused`, `ended`, `error` — with one `onState` callback, so the transport can show a spinner instead of a Play button that does nothing.

The rest of the pass, all from `fe0ebc2`:

| Area | What was wrong | What it is now |
| --- | --- | --- |
| Toasts | four messages, one fixed 7 s timer, errors outliving their usefulness, nothing dismissible | 2.5 s general / 5 s error, identical messages refresh instead of stacking, max 3, × on each, above the dock on desktop and under the header on phones |
| Touch | a press grabbed the pointer and moved the layer; the rotation grip was drawn 34–48 px above a graphic near the top of the phone preview, off-canvas | press selects only; movement starts after 10 CSS px; capture after a confirmed drag; `pointercancel` reverts without history; grip pulled inside the canvas |
| Undo / redo | in the top bar, and the shortcuts fired inside text fields | on the preview toolbar in both shells, disabled from `canUndo`/`canRedo`, `Ctrl/⌘+Z` and `Ctrl+Y` that yield to a focused field |
| Type | monospace chrome, Korean tracking 0.10–0.16 em | Pretendard 1.3.9 bundled (OFL 1.1, WOFF2 for the UI and static OTF for the companion), tabular figures, 0.01–0.02 em |
| Audio | `play()` returned `false` on a suspended context and the controller turned it into one generic warning | suspended/interrupted contexts resumed and re-checked, typed failure reasons with a retry button, loading state, one token guarding rebuilds and resumes |
| Samples | phone shell had no sample entry | three 1920 × 1080 / 30 fps / 12 s seamless loops (Aurora Motion, Ocean Sunset, Cosmic Drift, CC0) applied as fixed, fill, centred, looped, muted background video layers |

The sample loops were rendered by `tools/make-sample-videos.py` with periodic fields in the loop phase, so the seam is exact rather than crossfaded. The companion resolves the same `samples/videos/…` path its own public folder ships, which is why an export made offline still contains a moving background.

## Preview equals export, and it is measured

The parity check is the one number that keeps the rest honest: a project is exported to MP4 through the companion, then the same project is rendered in the Studio at the same timestamp, and the two frames are compared.

| Point in the week | Result |
| --- | --- |
| V2 stills vs companion | PSNR in the 33 dB range, about 1% of pixels changed |
| V2.4 export (1920 × 1080, libx264 + AAC, 6 s) | mean channel difference 1.36%, band centre at the same 561.5 px |
| V2.4.1 export vs preview, 3.0 s | SSIM 0.9889, PSNR 29.65 dB (H.264 and frame interpolation account for the rest) |

A 60-minute render was measured in five-minute segments, because the QA container kills a process after five minutes: 39.1 frames per second on two vCPUs with no GPU, peak RSS 321 MB, A/V drift 0 ms at the end.

## What was not run

Five things stayed unverified, and none of them is reported as a pass:

- **Playwright WebKit and real iOS Safari.** The host has no GTK4/GStreamer/X11 runtime for Playwright's WebKit build; Ubuntu packages were unpacked locally to get it to start, but WPE's EGL path needs a Mesa DRI extension this container does not provide (`did not find extension DRI_Mesa version 1`). The mobile Chromium touch run and the engine's explicit suspended-context handling are the evidence that exists.
- **macOS and Windows companions.** VideoToolbox, NVENC, QSV and AMF are prepared in code; only Linux libx264 was actually used to encode. `node companion/dist/companion.mjs capabilities` is the check on a real machine.
- **A single-process 60-minute render.** Measured in segments, as above, not in one process.
- **CI.** The GitHub App this workspace pushes with has no `workflows` permission, so `.github/workflows/` is a documented template (`docs/ci.yml.example`), not a running gate.
- **Two tabs on one origin.** The newer autosave is reported rather than silently overwritten.

The known-limitations file also states the smaller edges: background images are positioned only inside their layer box (0.5–4× zoom, −100…100% offset), 4K video sources are decoded down to the composition size, a background video's own audio is always discarded, and the companion token sits in `~/.ljoma/companion.json` at 0600, in plaintext.

## Final numbers

At `8233622`, the build deployed as `13f550a`:

| Check | Result |
| --- | --- |
| `npm test` | 330 / 330 |
| Source | 22,242 lines of TypeScript / TSX; 5,255 lines of tests |
| Visualizer vocabulary | 18 presets (8 Classic, 4 V2.1 premium, 6 AE), 9 geometries, 10 render styles, 6 motion styles, 13 palettes |
| UI/UX final correction | 227 / 227 (8 viewports × 2 themes), console errors 0 |
| V2 support matrix | 31 / 31 combinations rendered |
| Browser E2E (desktop 1440 × 900, mobile 390 × 844) | 15 / 15, 15 / 15 — including a real MP4 export |
| Preview / export parity | SSIM 0.9889 · PSNR 29.65 dB |
| Pages deployments to date | 11, from 2026-11-30 10:47 to 2026-12-05 21:06 KST |

## What the week taught

- **An engine swap is a compatibility problem before it is a rendering problem.** The `geometry` field and the retired-shader fallback are the reason three rebuilds did not cost anyone a project.
- **A preset is a specification.** "Make the Classic eight look premium" became a table of unit counts, stroke widths, ramp saturations and trail values, and a test that guards the intent — V2.1 units only, trail ≤ 0.1, ramp saturation ≤ 0.4.
- **A selection box is part of the renderer.** If the box is computed by anything other than the code that draws the graphic, the two will disagree, and the disagreement will be visible on every resize.
- **The end of a timeline is a special case.** A half-open interval is the correct default everywhere except the last frame, which is exactly where a player stops.
- **Delete loudly, but keep the ids.** The shaders were removed in a day; the ids stayed long enough to be recognised and rejected cleanly.

LJÓMA is live at [hyangdan2.github.io/PKPilot0021](https://hyangdan2.github.io/PKPilot0021/) — the web preview runs without the companion, and export needs the local build. The repository is [github.com/HyangDan2/PKPilot0021](https://github.com/HyangDan2/PKPilot0021), and the three pull requests that closed the visualizer work are [#1](https://github.com/HyangDan2/PKPilot0021/pull/1), [#2](https://github.com/HyangDan2/PKPilot0021/pull/2) and [#3](https://github.com/HyangDan2/PKPilot0021/pull/3).

**Upstream and third-party.** LJÓMA reads music data from SONA Music (`HyangDan2/PKPilot0016`), pinned at `fe9d58a` as a byte-identical, one-way vendored copy of nine files, with SHA-256 hashes in `UPSTREAM_LOCK.json` and a `npm run upstream:verify` gate. FFmpeg is used by the local companion under its own licence, Pretendard is bundled under SIL OFL 1.1, and the three sample loops are CC0. Product and project names belong to their respective owners.
