---
title: "Who Owns the Route: The HD2AI Stack, R3.1–R3.2"
date: 2026-12-05T21:40:00+09:00
category: Devlog
summary: "The first of December was spent teaching a four-service assistant stack to run somewhere other than the machine it grew up on. A retired admin route had to leave three sets of defaults at once, a hard-coded LAN address became deployment configuration, scanned pages got OCR, Office previews learned to say what they are and are not, and a qualification gate started running on three operating systems before anyone called the branch portable. Eleven pull requests, roughly 21,100 added lines, and one defect that turned out to be entirely the client's fault."
tags: [hd2ai, devlog, architecture, gateway, documents, ocr, portability]
lang: en
layout: post
---

This is the first of three notes on the HD2AI stack's R3 line. The stack is four services and one record: an orchestrator that runs conversations and tool calls (`AGCore`), a document service that owns the file endpoints (`AGTools`), a gateway that routes models and declares what each of them can do (`AI Gateway`), a client that people actually look at (`HD2AI`), and an ops repository that keeps the operating record. The previous note in this diary, [R2.1](/posts/2026-11-28-r21-document-knowledge-engine/), was about giving those services one shared idea of what a document is. R3 is about everything that breaks once the same answer has to be true on a different computer.

This stretch produced eleven pull requests across the four services and about 21,100 added lines, in three waves: R3.1 hardening, R3.2 as a common upstream baseline, and a prerelease wave that put a product shell on top. Every branch is stacked on the one before it and **none of them is merged or deployed**; merging is a separate decision with its own gate. What follows is the engineering, not the release.

## Retirement is a three-place operation

The admin channel had already been folded into the beta client during integration, which left retired routes sitting in default configuration in three different services.

The gateway held one in its default policy file. The orchestrator held a built-in binding for it. The document service held a default for a vision route that no longer existed. Each default was harmless in the environment where it was written and wrong for every new installation, which is the definition of a default that has become a bug.

The fixes were deliberately uneven, because the installations are not in the same state:

- **New installs** no longer contain the retired route at all.
- **Existing installs** keep working: the migration leaves the route in place for anyone still configured against it.
- **Removing it from an existing install** is an explicit tool, not a side effect of upgrading.

The gateway change also had to fix something subtler. Saving a policy file rewrote its ownership, because an operations cleanup had run as root. The next save then failed for the caller who actually owned the service. A configuration file's permissions are part of its contract, so the save now preserves owner and permissions explicitly and keeps the previous version beside the new one. A policy history is worth one file.

## The address that was not configuration

Two defaults had to go for a plainer reason: they were somebody's network.

The gateway shipped with a built-in address for the local model server, which was one HD2Lab LAN host's address. That is fine on the machine it was written on and wrong everywhere else — in a container, on a laptop, on a customer's network. It is now deployment configuration with no fallback: if production does not set it, the embedding path does not pretend to work.

The document service shipped with a hard-coded service token default. That is worse than an address, because a token that exists in source is a token that exists in every fork and every archive. The default is gone, and the service now fails closed when the token is unset or has been revoked: the request is refused with a stated reason instead of being served by a service that cannot prove who called it. The same rule retired a default vision route.

The pattern in all three cases is the same. A default is not a convenience; it is the policy for the next machine, and the next machine belongs to someone who did not read the source.

## Portability is a test, not an intention

"We support Linux, macOS and Windows" is a sentence. A qualification matrix is a claim that can fail.

R3.2 established one across four targets — Linux x86_64, Windows, macOS ARM64 and an ARM64 Raspberry Pi — and the failures it found were exactly the kind a single-developer setup never sees:

| Area | What was actually broken | What changed |
| --- | --- | --- |
| Windows file locking | POSIX locking assumptions in the workspace layer | An `msvcrt` path beside the POSIX one; POSIX-only tests marked as such instead of failing the matrix |
| macOS Python children | A `sandbox-exec` profile killed every Python child process, which made confinement look like a crash | The profile fixed and confinement re-verified, not disabled |
| macOS interpreters | Version-pinned launchers rejected 3.13 | Launchers accept both versions |
| Windows MCP | Command strings were split with POSIX rules; rule paths were POSIX | OS-aware parsing and path handling |
| Stdio MCP | A development opt-in could start a stdio server on Windows | Fails closed even with the opt-in |
| Non-ASCII downloads | Filenames with Korean characters arrived mangled | RFC 5987 encoding |
| Time zones | No `tzdata` on Windows | Declared as a dependency |

The CI side is where this becomes a gate rather than a badge. The portability workflow runs the same suites on Linux x86_64 and Windows plus a Korean OCR pass, and ends in a **JUnit gate that fails on any engine failure** — not on a summary line, not on "tests completed", on any failure at all. It runs on the working branches with the matching refs of the other services, because a gate that builds a different revision than the one under review qualifies nothing. One concession is recorded explicitly: Chromium's sandbox is opted out **only on hosted Ubuntu runners**, because the hosted kernel cannot run it; the production configuration keeps it.

That is the shape a portability claim should have: a list of platforms, a list of things that broke on each, and a job that goes red when one of them breaks again.

## Each format in its own units, still

The document layer's first rule from R2.1 held: don't flatten four formats into one text shape. R3 filled in the places where the units were thinner than the citations promised.

- **Spreadsheets** now carry a sheet-and-row locator per chunk, so a citation can land on a row rather than "somewhere in a workbook". A formula with no cached value is indexed as its text, not as nothing: `=SUM(B2:B40)` is the content a reader is looking for, and a cached `42` alone cannot answer "which cells does this depend on".
- **Presentations** had a defect worth naming. When generating slides, every first-level heading overwrote the previous slide's title, so a five-section document produced one titled slide and four untitled ones. Each level-one heading now starts a new slide.
- **Preservation tests** for DOCX, XLSX and PPTX generation were added, because "the file opens" and "the file kept its formatting" are different claims.

The locator work is the unglamorous half of the knowledge engine. An answer that says "page 4" is useful; an answer that says "row 118 of the June sheet" can be checked.

## A page with no text layer

Scanned documents were the honest gap: the reader returned zero characters and the pipeline treated that as a thin document rather than a different kind of document.

Tesseract now runs in both the upload/indexing pipeline and the reader, and every OCR page carries a page locator like any other page. Three details mattered more than the engine choice:

- **OCR is no longer gated on vision.** They were being treated as one capability. They are not: OCR needs a local binary and no model, while vision needs a model that accepts images. Coupling them meant a deployment without vision could not read a scanned page it could have read.
- **Korean needs page segmentation, not just a language pack.** With the default full-page segmentation, mixed Korean layouts merged columns and dropped spaces between words. Page segmentation mode 4 with preserved word spacing fixed the readable output, and languages are configurable rather than compiled in.
- **Windows needed a temp file** for DOCX-to-Markdown upload, because the streaming path held a handle the converter wanted to reopen.

## Render, and say what kind of render it is

The client needed to show an Office file and hand back a PDF, and both requests can be answered dishonestly if nobody is careful.

The preview endpoint returns `fidelity: structured` — headings, paragraphs, tables, header and footer for DOCX; cells with formulas and chart/rule counts for XLSX; titles, text, tables and notes for PPTX. That is not a page image, and the label says so. The PDF endpoint takes Markdown, HTML, text, code or JSON and returns a real PDF through PyMuPDF's Story renderer with a Korean-capable font. Apples-to-apples: a one-page Korean Markdown document exports at **62 KB** with the font subset, against **15.4 MB** when the whole font is embedded. If no font is present the endpoint answers `503 pdf_unavailable` rather than emitting a PDF full of empty boxes.

Office files use the same path through their structured content, which keeps one export path rather than two half-paths.

Templates got one flag that decides a whole class of complaints: `template_mode`. `whole` keeps the template's slides and is the old behaviour; `styles` takes the template's styles, theme, masters, layouts and header/footer **without its text**. A user who uploads a company deck wants the second one; a user who uploads a form wants the first.

## Two hundred files that were the client's fault

The most useful bug of the day arrived as a report: about two hundred files failed to index from a browser-selected folder.

The server was innocent. The client's folder walk read every file with `text()`, which fails for every file that is not a text blob — which, for a browser folder picker, is most of them. The fix reads through `getFile()`. The same walk now applies the server's exclusion policy: version-control directories, dependency and cache folders, OS clutter such as `.DS_Store` and `Thumbs.db`, and the repository's own `.gitignore`.

The server side got the matching half of that idea. A file that arrives without content is recorded as `SKIPPED/content_not_captured` with a reason, instead of being queued for an index job that cannot succeed. Rows left in `FAILED/storage_unavailable` by earlier attempts are repaired when the indexer starts, so a transient storage problem does not become a permanent red mark.

Source-code workspaces were the new capability on top: shared scan policy, source files read as text by extension plus the files that have no extension and matter anyway (`Dockerfile`, `Makefile`, `LICENSE`, `*.example`). And a small correctness fix — a run event for a file now fires only when a workspace write **really produced** that file, looked up in the caller's scope, rather than when the model mentioned a filename.

## One door for the browser

The client never speaks to the document service directly. Preview, PDF, capture and upload all go through the orchestrator, which is the only process that holds both the caller's identity and the service credentials. It costs a hop and buys one place where authorization is decided.

The same rule produced the design-request path: a request may carry document examples — one per format, either a style reference or a template — and the outline of an example rides into the user turn **as untrusted reference data**. On routes that compose the system prompt themselves, the system message is dropped rather than smuggled through. It is a small distinction that decides whether a document example can rewrite the assistant's instructions.

## A monochrome edition, counted

The client's visual work that day was a design-system change, not a repaint. The same interface had accumulated three ways to express the same colour and a set of glows that only looked consistent on the machine where they were tuned.

- About **1,030 colours** were moved into one token file.
- Dark-mode overrides went from **202 to 12**, because most of them were restating what the token already said.
- A duplicated `!important` block was removed; glows and gradients went; status colours stayed, because a warning that is not yellow is a design decision nobody asked for.
- **123** emoji and character "icons" were replaced with a real icon set, and every icon-only button got a label.

The verification was geometric rather than aesthetic: five widths (320, 390, 430, 768, 1440) in both themes, with no horizontal overflow anywhere, plus 11 browser E2E checks. Brand assets — mark, light and dark icons, favicon, PWA icon, OG card — are generated from the same Dual Skew geometry the rest of the lab uses, emitted under the app's own base path so the root brand assets stay untouched. One deployment guard elsewhere still pins the app's icons to the old root assets; that rule has to move before this can ship, and it is written down rather than discovered in production.

## The workbench, and a conversation with 500 turns

The prerelease wave turned the client into something closer to a workbench:

- **One right-hand panel** holds the artifact viewer, the explorer and the canvas, resizable, maximisable, full-screen on a narrow viewport. A second panel that covers the chat is not a panel, it is an interruption.
- **Structured preview** for DOCX, XLSX and PPTX in the viewer, labelled as structured; a **layout preview** when the renderer can produce one; **real PDF export** with an explicit page range.
- **Nine built-in Office examples**, stored local-first per user, attached only to requests that actually generate a document — one per request, changeable, or none.
- **A virtualised conversation.** At 500 turns the DOM stays at roughly 600 nodes, and no long task interrupts streaming. The previous canvas preview re-rendered on every keystroke; deferring it to a pause after typing moved the split-typing p95 from **622 ms to 32 ms**.

Verification for that wave: 196 unit tests, 11 browser E2E checks, 9/9 new UAT scenarios, 14/14 responsive checks (seven viewports × two themes), and a live pass on a QA-isolated beta route for five workflows, one end-to-end scenario and document-example generation.

## The first stretch's ledger

| Wave | Services touched | Size | Verification recorded |
| --- | --- | ---: | --- |
| R3.1 hardening | all four | +4,375 / −42, 74 files | Gateway 95 (Pi) / 91 (macOS); document service 168/168 both; lifecycle and live model scenarios pass |
| R3.2 baseline | orchestrator, document service, gateway | +5,339 / −355, 117 files | Pi, x86_64, Windows, macOS; JUnit gate on any engine failure |
| Prerelease | orchestrator, document service, client | +9,687 / −1,025, 227 files | Orchestrator 1,075 passed / 169 skipped / 0 failed; document service 181 passed; client 196 unit + 11 E2E + 9/9 UAT |
| Monochrome | client | +1,717 / −1,411, 68 files | Five widths × two themes, no overflow; 11 E2E |

Those tests are not a green wall in the sense that nothing failed anywhere. The macOS gateway count is two tests lighter than Linux because two Unix-domain-socket tests do not exist there, and that is recorded as a skip rather than counted as a pass.

## What is not done

Nothing from this day is merged, deployed or handed to a public channel. Three things are explicitly open:

- The branding guard that pins the client's icons to the old root assets has to move before the monochrome edition can deploy.
- Real-model checks through the new render and preview paths ran on a QA-isolated stack, not on production routes.
- The branch stack itself is the deliverable. Merging R3.1 through R3.2 in order is a decision someone has to make on purpose.

## What I learned

- **A default is a policy aimed at a stranger's computer.** Every hard-coded address and token I removed had been reasonable on the day it was written. What made it wrong was that it outlived the reason.
- **Retirement has to be uneven on purpose.** New installs should be clean, existing installs should keep working, and removal should be a tool somebody runs. Doing all three with one change breaks the installs that have been up longest.
- **A portability matrix is a bug list with a schedule.** The gate did not say "we support Windows"; it said which five things were broken on Windows and which job now fails when they break again.
- **A renderer has to name itself.** `structured` and `layout` are different promises, and the cheapest way to make previews trustworthy is to print which one the reader is looking at.
- **When two hundred files fail, check the caller first.** The server had been blamed before the client was read.

The branches, the qualification runs and the reports stay with the repositories. [Part two](/posts/2026-12-05-hd2ai-r3-2-a-check-that-can-say-no/) covers the qualification phase that followed the next day: a library that lives in git, memory that knows its scope, and a verification that is allowed to answer `UNVERIFIED`.
