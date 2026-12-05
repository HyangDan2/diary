---
title: "LUMINÉA: A Ray Tracer in a Browser Tab, and an Energy Ledger That Had to Close"
date: 2026-12-05T22:15:00+09:00
category: Devlog
summary: "LUMINÉA's first commit is dated 15:20 on December 2; R1.0.0-rc.2 was live on GitHub Pages at 09:33 the next morning, with 128 unit tests and an energy balance closed to −4.7e-12. By December 4 the same repository carried a CAD-kernel PoC that took the guard simulation from 19.259 s to 107.6 ms and an extraction-optics branch whose −1.1e-5 energy error turned out to be an accounting omission, not physics."
tags: [luminea, pkpilot0022, devlog, optics, ray-tracing, cad, webassembly]
lang: en
layout: post
---

LUMINÉA (`HyangDan2/PKPilot0022`) is a 3D geometric-optics workbench that runs in a browser tab. It exists to answer a narrow question well: in an edge-lit backlight, where the LEDs sit against a light guide plate in a strip only a few millimetres wide, how much light couples in, how far it has to travel before it mixes, and how uniform it is when it gets there.

The domain makes the constraint interesting. A light guide plate is a transparent slab — 30 × 30 × 1.5 mm in the demo project, n = 1.49 — with five LEDs at the edge, 5 mm pitch, 2 × 1 mm emitting area, a 0.2 mm air gap, a 2 mm shading area, and a reflector 0.05 mm behind it at 98% reflectance. Light enters the entrance face, is trapped by total internal reflection, and is supposed to leave through the top face after mixing. In R1 there is no extraction pattern, no diffuser and no prism sheet, so most of it leaves through the sides — which is the physically correct answer for an ideal slab and a useful reminder that a simulation is only as useful as the model it states.

Everything runs in the page: no server, no account, no upload, no CDN, zero external requests during use. The engine, `GEISLI`, is plain TypeScript that imports neither React nor Three.js, so the same code runs in Vitest, in a Web Worker, and in the viewport.

## Eighteen hours to a release candidate

| Stage | Scope | Landed as |
| --- | --- | --- |
| R1.0.0-rc.1 | P0 foundation, P1 geometry + physics, P2 ray modes + 3D viewer, P3 detectors + analysis, P4 sweep, P5 persistence and export, P6 verification | PR [#1](https://github.com/HyangDan2/PKPilot0022/pull/1), 106 files, +22,270 / −2 |
| R1.0.0-rc.2 | four workspaces, physics corrections PHY-FIX-01~06 + ADD-01~05, qualification | PR [#2](https://github.com/HyangDan2/PKPilot0022/pull/2), 66 files, +7,142 / −2,890 |
| R2.0.0-poc.2 | one geometry, CAD kernel, guard optics, fast Monte Carlo | PR [#3](https://github.com/HyangDan2/PKPilot0022/pull/3) — open |
| R2.1.0-poc.1 | extraction pattern optics, output detector, energy ledger | PR [#4](https://github.com/HyangDan2/PKPilot0022/pull/4) — open |

R1 was merged into `main` at 09:32 on December 3 and deployed at 09:33; RC2 was merged into the R1 branch in the same minute, as a stacked pull request. That is the build on Pages today: `R1.0.0-rc.2`, 128 unit tests across seven files, and 34 browser checks against the GitHub Pages sub-path.

R2 is not deployed. Both pull requests are open, one stacked on the other, and the last section explains why the licence is a release gate rather than a formality.

## The physics that has to be exactly right

A ray tracer that is approximately right is a rendering. LUMINÉA's tests are written against analytic answers, not screenshots, and the table is the specification:

| Test | Reference | Measured |
| --- | --- | --- |
| Normal incidence | R = ((1 − 1.49) / (1 + 1.49))² | 0.0387251819, T = 0.9612748181 |
| Snell | asin(sin 45° / 1.49) | 28.331246° |
| Critical angle | asin(1 / 1.49) | 42.15518425° |
| Fresnel split | R + T = 1, 0–89° | max error < 1e-14; r_p = 0 at Brewster 56.3° |
| TIR | θ > θ_c → R = 1 | 45° inside: R = 1.000000, T = 0 |
| Lambertian | E[cos θ] = 2/3 | 0.6667 ± 0.002 over 200,000 samples |
| Beer–Lambert | exp(−αL) | 0.904837418 (1e-12) |
| Energy, 10,000 rays | 0.1% | −1.155e-14 |
| Energy, 100,000 rays | 0.1% | −4.688e-12 |
| Reproducibility | same seed, same buffer | byte-identical positions |

The engine is non-sequential and branching: at every Fresnel interface it follows both the reflected and the transmitted ray, down to a maximum bounce count and a minimum power threshold, with whatever is left below that threshold summed as residual flux. Detectors are observation planes — they record crossings without absorbing power — so their readings never enter the energy balance. That rule has a dedicated test (PHY-12), because double-counting a detector is the easiest way to make a beautiful, wrong energy budget.

## RC2: six corrections, five addenda

The RC1 workbench had thirteen KPIs and a physics problem underneath them. RC2 was the pass that made the numbers honest.

**Uniformity included zero-power bins.** RC1 excluded empty bins, so a design with a dark edge scored well. RC2 evaluates the whole ROI: a profile of `[100, 100, 0, 0, 100, 100, 0, 0]` now scores 0%, and if the whole range is zero, the report says there is no valid number rather than dividing by a convenient denominator. Statistical sufficiency moved to a separate Sampling Confidence record — zero-hit ratio, effective sample size, relative noise, half-run convergence.

**Guided power had to mean inside the plate.** The X-scan now counts only segments propagating inside the LGP as guided power, reports air paths separately as `externalForward` / `externalBackward`, and keeps forward, backward and net for each detector.

**Detector filters were global when they should have been per-detector.** Source, ray class and crossing direction are now evaluated for each detector, on the final classification of the ray.

**Horizontal and vertical distributions overwrote each other.** `horizontalHalfAngleDeg`, `verticalHalfAngleDeg` and their cutoffs are now independent, normalised over the 3D solid angle, with a schema migration and a warning for RC1 files.

**The entrance Fresnel was unaccounted.** Incident, reflected, transmitted, first-entry and re-entry are now separate quantities, and coupling is measured on the first entry only: at normal incidence into PMMA, 0.038725 W reflected and 0.961275 W transmitted out of 1 W.

**The shading boundary was not opaque.** It is now an opaque mask with `reference`, `absorbing` and `reflecting` modes; transmitted power through an opaque boundary is zero, and A + R = 1.

On top of those, ADD-03 gave every result a lifecycle — project revision, config hash, run ID and status — so a late message from an older run cannot overwrite a newer one, and a change to geometry or a filter marks the result `STALE` instead of leaving a number that no longer describes the scene. ADD-05 added five analytic reference cases (REF-01~05).

The four-workspace shell came with the same pass: Design, Trace, Analysis and Sweep under one toolbar, with workspace changes that do not reset the project or re-run the solver, a model tree with a property drawer that opens only for a selection, context controls that are mutually exclusive, and a KPI band of four numbers — coupling efficiency, shading-edge uniformity, mixing distance, guided power — above a collapsible detail area that holds the other nine.

## The workbench got slower on purpose

RC2 is 10–15% slower than RC1: 10,000 rays in 1.40 s instead of 1.27 s, 100,000 in 9.24 s instead of 8.03 s, 1,000,000 in 71.8 s instead of 65.4 s. The report lists all five causes instead of hiding them: per-detector filters evaluated at every crossing, the entrance Fresnel accounting, the X-scan checking inside/outside and Y/Z membership per segment, independent H/V inverse-CDF sampling, and the config hash.

None of those is optional for correctness, and none was optimised away to make a number look better. The detector instrument itself has a price that is easy to see:

| Configuration, 100,000 rays | Time |
| --- | ---: |
| No instrumentation | 5.46 s |
| Four detectors, X-scan at 4 stations | 6.03 s |
| Four detectors, X-scan at 32 stations (all KPIs) | 8.03 s |

The 100,000-ray energy balance of the demo project closes like this: 5.000000 W in, 4.367066 W coupled (87.34%), 0.020358 W top leakage, 0.000022 W bottom leakage, 4.899137 W side leakage, 0.080422 W absorbed, 0.000046 W residual, error −4.688e-12. The side leakage is not a bug. It is what an ideal slab does without an extraction pattern — and R2 is where that pattern arrives.

## Deployment: the workflow the app could not push

The GitHub App this workspace pushes with has no `workflows` permission, so the deployment workflow could not be created from here; the repository owner added `.github/workflows/deploy.yml` through GitHub itself. The header of the template still explains the blockage, which is why the file looks like a workaround even though it now runs.

Its first run failed, and the log is short: `No test files found, exiting with code 1`. The workflow had been committed on top of the empty scaffold (`378a9f2`, parent `5856bda`), so it built a repository that had no tests yet. The run on the R1 merge commit (`284956e`) then passed every gate — type check, mandatory unit tests, production build, Pages artifact, deploy — and the site has been live since:

[hyangdan2.github.io/PKPilot0022](https://hyangdan2.github.io/PKPilot0022/)

E2E runs against a local server that reproduces the `/PKPilot0022/` sub-path, with `base: './'`, 34 of 34 checks, zero external requests and zero console errors. Real GPU, Safari, Firefox and iOS devices were not part of R1's evidence: the browser work ran on Chromium with SwiftShader.

## R2: one geometry, a CAD kernel in a worker, and a 179× speed-up

R2 changes what the simulator is. R1 modelled the LGP as analytic planes and the LEDs as analytic boxes. R2 makes a CAD B-Rep the single source of truth for rendering, optics and export, and loads a real CAD kernel — OpenCascade 8.0 through `replicad-opencascadejs` 1.2.1 — in a Web Worker.

The kernel's WASM is 22,942,327 bytes (21.9 MiB), single-threaded because GitHub Pages cannot send the COOP/COEP headers a shared-memory build needs, and it is never part of the initial bundle: the app shell stays at roughly 850 kB and the kernel loads when the CAD workspace opens.

| Step | Measurement |
| --- | --- |
| Kernel load (worker) | 249–268 ms local; 474 ms in the browser |
| Fourteen parts synchronised | 27 ms; only changed revisions rebuild |
| STEP write, 3 solids | 48,700 B, 1,079 entities, 141–148 ms |
| STEP write, full assembly, 13 parts, AP242 | 203,334 B, 135–275 ms |
| STEP read, 13 bodies with mesh | 650–676 ms |
| Native ↔ round-trip dimensions | 0 mm maximum error on all 13 parts |
| Native ↔ round-trip optics | coupling Δ0 W, leakage Δ1e-5 W, absorbed Δ8.2e-5 W |
| Triangle BVH, 12-triangle LGP | 0.20 ms build, 3 nodes |
| Guard ON vs OFF, 2,000 rays | total leakage 4.919 → 2.659 W (−45.9%), balance 1.6e-12% |
| Serration ON vs OFF | horizontal angle p50 17.1° → 34.0°, p75 26.5° → 53.0°, power unchanged |
| Mixing distance with serration | 22.03 → 4.22 mm; ROI-end uniformity 0.611 → 0.680 |

The CAD work has its own traps, and the report names them. `write.step.schema` only takes effect after a writer exists, so setting AP242 before the first writer silently produces AP214. `Write()` accepts only a relative path; an absolute path fails with `IFSelect_RetVoid` and no file. The build has no `STEPCAFControl_Reader`, so an exported assembly keeps PRODUCT names but a re-imported one reconstructs hierarchy from the exchange text on a best-effort basis. A Shell cannot be a dielectric — it needs a closed Solid with a consistent normal, corrected from the B-Rep face orientation.

Then there is the opaque housing. A closed six-sided guard cavity makes rays bounce hundreds of times; by CP4 an imported six-face guard at 500 rays took 19.2 s, and the native CP2 measurement needed 4–5 s for 2,000 rays. The correction branch (`fix/r2-poc-geometry-performance`) replaced deterministic branch splitting with a fast Monte Carlo solver — Fresnel R/T sampled once with the weight kept, a single reflection direction for reflector and guard hits, Russian roulette below a power floor — while keeping the deterministic solver for single rays, fan views, the inspector and reference tests.

| Rays, guard-heavy project | Before | After |
| --- | ---: | ---: |
| 500 | 19.259 s | **107.6 ms** (179×) |
| 2,000 | — | 179.0 ms |
| 10,000 | — | 711.3 ms |
| 100,000 | — | 5.441 s |
| Detector preview, cached | — | 1.4–5.8 ms |

Fast Monte Carlo is not free. At 100,000 rays it differs from the deterministic solver by −0.041% in coupling, −0.015% in guided power, +1.116% in final escape, +0.140% in absorbed and +0.599% in guard absorbed. The escape difference is the one worth stating: it comes from the deterministic solver's residual cut-off policy, not from the physics, and the report says so instead of presenting the faster solver as strictly better.

## R2.1: the energy ledger that was off by 1.1e-5

The extraction branch adds the part R1 deliberately omitted: a pattern on the bottom face that lets light out. Patterns can be uniform, linear, nonlinear with a gamma, segmented, or a custom CSV, with shading exclusion, bilinear sampling and normalisation. A new output detector sits 0.1 mm above the LGP top face, and a surface-output analysis accounts for six terms with eight KPIs and nine charts. A pattern sweep varies probability, gamma, pattern X and absorptance against output efficiency and uniformity.

The interesting number was small: the energy balance carried a residual of about −1.1e-5. Small enough to ignore, large enough to be wrong. It was not physics. Russian roulette changes a ray's weight when it survives (`w /= p`) and drops the weight when it is killed; those two quantities were not being written to the ledger. The fix introduces an identity that must hold in a single run:

```
initial + RR gained − RR killed − accounted = 0
```

Measured, it holds at 1e-14 to 1e-12. The same noise had a second consequence: the sweep's case validator read Russian-roulette variance as an "energy balance error" and could discard a perfectly valid case. Validity is now judged on conservation, not on the estimator's variance.

The integrated experiments show what the model can do:

| Case, 10,000 rays | Output efficiency | Y-column uniformity | End-face leak | Final escape |
| --- | ---: | ---: | ---: | ---: |
| Propagation only | 0.81% | 6.4% | 0.2061 W | 0.0409 W |
| Uniform extraction, 10% | 19.23% | 45.3% | 0.1462 W | 0.9617 W |
| Gradient extraction, 5→35% | 32.72% | 49.7% | 0.1096 W | 1.6364 W |
| Serration + gradient | 26.66% | 51.0% | 0.0542 W | 1.3331 W |
| Best case, constrained sweep | 35.15% | 51.8% | — | 1.7575 W |

Extraction is faster than propagation in this model — 100,000 rays in 4,541 ms with the pattern on versus 6,048 ms with it off — because a pattern that pulls rays out of the bottom face reduces the average number of inside bounces from 18.98 to 12.19. That is a real effect, and the report gives segments per second alongside the ray count so the comparison cannot be mistaken for a shortcut.

## What LUMINÉA does not claim

- **R1 models an ideal planar LGP.** No extraction pattern, diffuser, prism sheet, LED lens or housing. Top and bottom leakage near zero with side leakage dominating is the correct result for that model, not a prediction of a real backlight's luminance uniformity.
- **No polarisation, wavelength dependence, diffraction or surface scattering.** Fresnel is the unpolarised average; one refractive index and one absorption coefficient (550 nm); reflectors are ideal specular plus ideal Lambertian.
- **Uniformity depends on the surface being evaluated.** The headline number is the Y-profile at the ROI end; the primary detector's own Min/Max at the shading length is a different, lower number, and both are reported.
- **Mixing distance is sensitive to ray count.** At 10,000 rays the confidence is `insufficient` (a 5.7 pp difference against a half-run); at 100,000 it converges to 18.28 mm and ROI-end uniformity moves from 71% to 90%.
- **1,000,000 rays takes about 72 s on CPU**, with progress and cancel. Two million was not tested.
- **R1 is a PC engineering tool.** Mobile layout was not in scope, and the browser evidence is Chromium with SwiftShader.
- **The CAD branch is a proof of concept.** Guard B-Rep and the analytic guard model still disagree by 0.25 mm (the correction branch addresses it), the `STEPCAFControl_Reader` is absent, face mapping does not survive a different STEP identity by design, and a nested dielectric boundary is booked as absorption rather than guessed.
- **The licence gates the release.** `replicad-opencascadejs` is LGPL-2.1-only, the WASM is shipped as a separate replaceable asset, and third-party notices are written. Whether the corresponding-source hosting is adequate has **not** been verified — so formal deployment of R2 is on hold, and both R2 pull requests are open rather than merged.

## Final numbers

At `284956e`, the build deployed on December 3:

| Check | Result |
| --- | --- |
| `tsc --noEmit` | pass |
| `npm test` | 128 / 128 (7 files) |
| `npm run e2e` | 34 / 34, sub-path, zero external requests, zero console errors |
| Energy balance, 10k / 100k / 1M | −1.155e-14 / −4.688e-12 / −1.99e-11 |
| Performance, 10k / 100k / 1M | 1.40 s / 9.24 s / 71.8 s |
| Source / tests | 13,169 lines / 1,841 lines |
| Project schema | 1.1.0, with automatic migration from RC1 files |

On the R2 branches: 186 tests at the CAD PoC, 200 at `R2.0.0-poc.2`, 231 at `R2.1.0-poc.1` (19 files), with 23/23 and 53/53 browser UAT checks respectively.

## What the release taught

- **An energy budget is a test, not a report.** The 1.1e-5 residual was small enough to ship and specific enough to find a missing ledger entry. The identity is now the assertion.
- **A detector must not touch what it measures.** Keeping observation out of the balance is the difference between a measurement and a model that has been quietly changed by watching it.
- **A slower correct pass is cheaper than a fast wrong one.** RC2 gave up 10–15% and gained a uniformity number that does not flatter a dark edge.
- **A CAD kernel is an asset with a licence, not a dependency.** 21.9 MiB of WASM, LGPL, replaceable file, and a release gate that stays closed until the source obligation is settled.
- **The first deployment failed on an empty repository.** The log said `No test files found`, and that is worth keeping: a green pipeline that never had tests is not evidence.

LUMINÉA R1.0.0-rc.2 is at [hyangdan2.github.io/PKPilot0022](https://hyangdan2.github.io/PKPilot0022/). The repository is [github.com/HyangDan2/PKPilot0022](https://github.com/HyangDan2/PKPilot0022); R2 is in pull requests [#3](https://github.com/HyangDan2/PKPilot0022/pull/3) and [#4](https://github.com/HyangDan2/PKPilot0022/pull/4).

**Scope and credit.** LUMINÉA and the GEISLI engine are independently developed for geometric optics based on published physical models. The demo geometry is for development verification and is not a product specification. Results from an ideal planar model must not be read as the luminance uniformity of a manufactured backlight. Third-party components — OpenCascade via `replicad-opencascadejs` (LGPL-2.1-only), Three.js and React (MIT) — remain subject to their own licences and notices.
