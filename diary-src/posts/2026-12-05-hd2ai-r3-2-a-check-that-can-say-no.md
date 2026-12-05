---
title: "A Check That Is Allowed to Say No: The HD2AI Stack, R3.3"
date: 2026-12-05T21:20:00+09:00
category: Architecture
summary: "R3.3 stopped adding capability and started proving it. A built-in library that lives in git with an approved production overlay, project memory that knows its scope, skill learning that cannot persist without approval, and a verification pass where a page is rendered, captured and judged — and where the only acceptable answers are GO, NO_GO, UNVERIFIED or NOT_APPLICABLE. Vision alone is never GO."
tags: [hd2ai, architecture, verification, memory, skills, qualification, vision]
lang: en
layout: post
---

This is the second of three notes on the HD2AI stack's R3 line. [Part one](/posts/2026-12-05-hd2ai-r3-1-who-owns-the-route/) was about making the same answer true on a different machine. This one is about the question that follows: how would you know?

R3.3 is the phase before R4, and it is mostly not new capability. It is four pull requests and about 18,100 added lines spent on mechanism that can refuse. A library that must be approved, memory that must stay in its scope, learning that must be proposed before it is persisted, and a verification step whose vocabulary includes `UNVERIFIED`.

## A library that lives in git

Skills, rules, workflows and tool notes had been living in the place where such things usually start: a database row that someone edited, and a second copy in the prompt, and a third copy in whoever remembered. That arrangement fails review, because there is nothing to review.

The Built-in Library is now files in the repository — six skills, core rules, trusted-handler hooks, seven workflows, tool notes, a credential-free MCP configuration, and a manifest with checksums for all of it. Git is canonical. Four rules keep that from becoming "the repository is also production":

- **A production overlay is separate and approved.** A draft is submitted, then approved, then applied. Draft and approved states are different values, not a flag someone flips on a Friday.
- **Drift is reported, not repaired silently.** If the running library differs from the approved manifest, the report says which file and which checksum, and nothing overwrites anybody's work.
- **Hooks are protected.** A trusted handler can be referenced by a skill; it cannot be replaced by one.
- **Export and import exist**, because a library that can only be read from one installation is a database again.

The workflow stack is built at startup rather than on first use. That is a small decision with a large consequence: the first request of a process sees the same library as the thousandth, so "it works after a while" cannot happen.

## Memory is a scope problem

Project memory shipped with four scopes — global, product, workspace, session — and the interesting part is not the CRUD. It is that every read has to answer *whose* memory this is.

The rules that made it usable:

- **Relevant-only injection.** Memory reaches the user turn by relevance within a token budget, never as the whole store. A memory system that pastes everything is a context leak with extra steps.
- **Conflicts are recorded, not resolved by last-write.** Two contradictory notes both survive, with revisions and a diff, so a human can choose.
- **Browser snapshots are read-only, and say so.** The workspace providers do not all have the same write authority; the one that cannot write states that instead of accepting a write and dropping it.
- **Revision invalidation is tied to the file.** A memory entry built from a workspace file is invalidated when that file's revision changes, which is the only reason a scope check is not enough on its own.

## Learning that has to ask

Skill learning is the feature most likely to become a silent configuration change, so its pipeline is deliberately long: **verify → extract → dedupe → propose → approve → persist → refresh the registry.**

Two constraints carry the design. Argument values are never sent during extraction — a learned skill may describe *how* a task was done, not *what* the user typed into it. And catalogs are workspace-scoped: a skill learned in one workspace cannot surface in another, and cannot shadow a Library skill of the same name. The proposal is a reviewable object, and nothing is persisted until someone approves it.

The client offers learning once per run, not on every turn. A suggestion that repeats becomes a prompt the user learns to dismiss.

## One registry, eighteen commands

The command registry is a single list of 18 commands plus one alias, served by the orchestrator and rendered by the client's slash palette. Each entry carries its availability and the **reason** it is unavailable. The help text and `/tool-guide` read from the same registry, so a command cannot exist in the palette and be missing from help, which is the usual failure of two hand-written lists.

The palette is not a static menu. `/skill` and `/workflow` expand against what the current project actually has, and the workflow run dialog reuses the existing workflow turn for approval and resume rather than opening a second execution path.

## Verification, with an outcome for every case

The verification step is the centre of R3.3, and it exists because "the model said it made the file" is not evidence.

The flow is: freeze the criteria, render the artifact, capture it, run deterministic checks, optionally ask a vision model, then answer with one of four outcomes — **`GO`, `NO_GO`, `UNVERIFIED`, `NOT_APPLICABLE`**. The vocabulary is the design. A two-valued system forces a cheerful guess whenever the evidence is missing; a four-valued one can say "I rendered it, the bytes are there, but no renderer was available to check the layout".

What gets rendered and captured:

| Artifact | Renderer | Capture | Deterministic checks |
| --- | --- | --- | --- |
| PDF | native | page images with renderer version, mode, fidelity and hashes | page count, text layer presence |
| DOCX / XLSX / PPTX | LibreOffice when installed | page images, same metadata | content presence, formula errors, bounds and overflow estimate |
| HTML | Chromium with the network blocked | viewport images | the page actually painted |
| Markdown | export path | rendered images | — |
| Images | direct | as stored | dimensions and hash |

Three rules keep the captures honest:

- **An unavailable renderer is reported, never substituted.** If LibreOffice is missing, the result says the layout was not rendered; it does not quietly return the structured preview and let the reader assume a page image.
- **The vision judge is a capability, not a model name.** Only a model the gateway declares as vision-capable can be asked, with reasoning off and answers constrained to a line format, parsed leniently. Vision alone can never produce `GO` — it can only fail a check.
- **A correction is a new revision with a side effect recorded.** Fixing an artifact does not overwrite the evidence that it was wrong. There are also guards for a run that makes no progress and for content that disappears between revisions, because both are how a "fix" hides a regression.

The client side of this is a verification panel: the timeline of checks, and page evidence you can click to the exact page that was captured. A verification report you cannot open is a status colour.

## The viewer says which promise it is keeping

The same discipline reached the viewer. Structured preview and layout preview are labelled separately, with the renderer named. PDF export takes an explicit range — all pages, or a stated range — and when a workbook is too large to export in one piece the answer is `export_too_large` or a stated sheet-and-row range carried in the response header, never a truncated file that looks complete. HTML preview runs inside the canvas sandbox under its own content policy.

The navigator rail got the least glamorous and most felt set of fixes: 6-pixel dots instead of a full-height line, the accent only on the active turn, a popover clamped to the viewport, a group list to reach a single turn in a long conversation, and an observer bug where the rail refused to draw the second turn.

## Qualification: the branches have to match

The portability gate from R3.2 was extended to the R3.3 branches, and the only code change the gateway needed was ten lines of CI. The substance is in two conditions:

1. The workflow runs on the working branches **with the matching refs of the other services**, because testing a client against a different orchestrator revision is testing a combination nobody will ship.
2. The Chromium sandbox is opted out **on hosted Ubuntu runners only**. Production keeps it.

The result: suites green on Linux ARM64 (the Pi), on Linux x86_64 and Windows in CI, and on macOS ARM64; the final gate pass on any engine failure. The live side ran the same 12 scenarios three times on a real vision model, plus Q1–Q12 and workflows W1–W5.

| Surface | Recorded verification |
| --- | --- |
| Orchestrator (R3.3) | Qualification suites green on Pi, x86_64 + Windows CI, macOS; live 12/12 × 3 on a real vision model; Q1–Q12; W1–W5 |
| Document service (R3.3) | 191 tests on Pi with LibreOffice; 191 on CI Linux and Windows; 190 + 1 skipped on macOS |
| Gateway (CI only) | Portability workflow with matching refs; gate pass |
| Client (R3.3) | 18 Node test files pass; `tsc` clean; E2E through the orchestrator stack |

The document service's numbers are the interesting ones: the count differs by platform because the renderer does. A test that needs LibreOffice is a different test from one that does not, and pretending they are the same test is how a matrix becomes fiction.

## What this phase did not prove

- **No UI for the library on the read side beyond the customizations panel.** The panel shows Library as read-only and the current project's memory, skills, rules, hooks, workflows and MCP/tool declarations, validated on the server and read back from the runtime. Editing the Library is still a git operation.
- **Vision judged images, not documents.** The judge checks a rendered page; it does not read the document and decide whether the content is right.
- **No production deployment.** The drop-in unit and its rollback are documented, and the tool profile gained one capability for verification. That is a plan, not a release.
- **One renderer per format.** LibreOffice, Chromium and PyMuPDF are three dependencies with three failure modes; the matrix names them but does not yet survive losing all of them gracefully.

## What I learned

- **A library needs a canonical copy in version control.** The moment skills and workflows exist only in a database, "approved" becomes a story someone tells. Files plus a checksummed manifest turn approval into a diff.
- **Memory without scope is a leak.** Four scopes and a relevance budget sound bureaucratic until the first workspace sees another workspace's notes.
- **Learning is a configuration change and deserves the same gate as one.** Extracting without argument values, proposing instead of persisting, and refusing to shadow were three small rules that made the feature reviewable.
- **The verification outcome is the product.** `UNVERIFIED` is what makes `GO` mean something. Without it, every check that cannot run becomes a pass.
- **A gate that runs on mixed revisions is decoration.** Matching refs across services is the least interesting line in the workflow and the one that makes the rest true.

[Part three](/posts/2026-12-05-hd2ai-r3-3-your-key-your-machine/) covers the last stretch: content-first drafts, a conversation that sends a cursor instead of its history, a desktop adapter that keeps a provider key in memory, and a budget that turned out to be the real architecture.
