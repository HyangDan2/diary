---
title: "Every Document, One Reference: R2.1 Predevelopment"
date: 2026-11-28T22:30:00+09:00
category: Architecture
summary: "Four document formats, five services, one contract. The predevelopment branch adds a DocumentReference every answer can point at, an evidence coverage record that says what was missing, and a partial result the client is allowed to receive. It also has to admit three things it did not verify."
tags: [knowledge-engine, architecture, contracts, rag, documents, testing]
lang: en
layout: post
---

The assistant stack behind HD2Lab had a document problem, and it was not parsing.

`AGCore` ran conversations and tool calls. `AGTools` owned the document endpoints. The `AI Gateway` routed models and knew what each one could do. `HD2AI` was the client. `Server-HQ` kept the operating record. Each had a working answer to "read this file". None of them had a shared answer to three questions that matter more once files can be PDF, DOCX, XLSX and PPTX:

1. **Which document is this sentence about?** A page number is not an identity; the same file can be revised between two turns.
2. **What did the answer actually read?** If a request names three sources and only two were available, a fluent answer is worse than an honest gap.
3. **Who is allowed to see the difference?** The client needs to show coverage, not just text.

R2.1 was scoped as *predevelopment*: one branch name, `feat/r21-document-knowledge-engine`, in five repositories, no merge and no deployment until the work is accepted.

## One contract, written once

The contract is a document and a Python module, and each service carries a structurally identical copy of the module:

- `AGPilot0005/docs/r21/DOCUMENT_KNOWLEDGE_CONTRACT.md` — the readable text.
- `AGPilot0005/app/knowledge/contracts.py` and `AGPilot0006/app/knowledge/contracts.py` — the type authority.

A conformance test pins the wire fields of ten core models as a golden file, and — when the other service's source is present in the sandbox — cross-compares 25 models and the error-code table. A field renamed on one side fails the test instead of failing in production.

The version is `dk/v1`. Thirteen extension ids describe what a build can do: nine frozen at `dk/v1` — page, slide and sheet-cell citations, structured chunking, artifact revisions, optimistic concurrency, a vision interface, keyword fallback, provider federation — and four that R2.1's second half added: `unified-document-reference`, `evidence-coverage`, `bounded-enrichment`, `synthesis-budget-reservation`. Consumers must ignore ids they do not know, which is exactly how four could be added on one side of the boundary without changing `AGTools` at all.

Three compatibility rules throughout:

- **Additive only.** No existing function signature or response field changed.
- **Feature flags default off.** `AGCORE_KNOWLEDGE_ENABLED` and `KNOWLEDGE_ENABLED` gate the new paths.
- **The old interfaces are untouched.** The `r2-w/v1+a02` workspace contract and the existing `/api/v1/documents` API behave exactly as before, which is why the branch could stay open for days without blocking anyone.

## Each format in its own units

A single "text + metadata" shape would have thrown away what makes each format useful. The engine gives each one its own unit and its own citation.

| Format | Unit of reading | Partial access | Editing rule |
| --- | --- | --- | --- |
| PDF | page (text, structure, tables, images) | page windows with a cursor; encrypted and damaged files reported | read-only; `page_N_no_text_layer` raises a warning and offers the vision/OCR hook |
| DOCX | heading, paragraph, run, table, image, header/footer, style, section | by structure (`heading path`, table index) | partial edits that preserve formatting and every element not named |
| XLSX | workbook, sheet, cell, range, formula, table, chart, named range, style, merged cell | row windows | cell edits and formula entry; formula and cached value are separate fields, and a write that invalidates a cached value says `formula_recalc_required` |
| PPTX | slide, layout, master, theme, shape, text box, table, chart, image, speaker notes | per slide and per shape | add, delete, reorder and partial edits; layout and theme preserved |

Two of those rows are the ones I would defend hardest.

**A formula is not its value.** A spreadsheet pipeline that returns "the cell says 42" cannot tell you whether it says `=SUM(B2:B40)` or `42`. Keeping the formula and the cached value as separate fields is what makes a re-export safe, and `formula_recalc_required` is how the engine refuses to pretend it computed something a spreadsheet application would have to recompute.

**A page with no text layer is not an empty page.** The engine reports `page_N_no_text_layer` and exposes the vision hook rather than returning zero characters. Whether the deployment has a model that can look at the image is a separate question, answered by the capability file.

## Vision is a capability, not a model name

The `AI Gateway` gained a capability module that is the single source of truth for what a model can do — including whether it accepts images. Nothing above it hard-codes a model name. If the capability file has no vision-capable model, the request fails closed with a stated reason instead of sending an image to something that will not read it.

That matters for a predevelopment branch because the operational model choice is not mine to freeze in code. The deployment record names the QA model it used; the branch does not.

## The answer that admits what it missed

The second half of the work (`WO-R21-ADD-01`) is the part I would keep even if the parsers were replaced tomorrow.

Every source in a conversation becomes a `DocumentReference`:

| Field | Why it exists |
| --- | --- |
| `source_type`, `document_id` | what kind of source, and its stable identity |
| `scope` | workspace or session attachment — the permission boundary, not a label |
| `revision` | which version of the document this answer read |
| `analysis_target` | which part was asked about (page, sheet, slide) |
| `citation_ref` | a deterministic string the answer can cite and the client can resolve |

Around it sits `EvidenceCoverage`: `covered`, `missing`, `failed`, each with a reason, the enrichment attempts made, and the budget that was left.

The flow of one request:

1. `available_refs` is assembled from the workspace inventory the conversation is bound to, plus the attachments of this turn.
2. `requested_refs` comes from an explicit selection (`att-…`, or a selected `wf_…`) **or** from filenames and identifiers in the request sentence.
3. If evidence is missing and there is budget left, the engine makes a **bounded** enrichment attempt — at most two by default (`AGCORE_EVIDENCE_ENRICHMENT_LIMIT`) — using the retrieval tool that already exists inside the same authentication scope. It does not go looking outside it.
4. A share of the input budget (`AGCORE_SYNTHESIS_RESERVE_RATIO`, 0.2) is reserved for the final synthesis, so a large tool result cannot crowd out the answer it was supposed to support.
5. If any requested source is still unavailable, the run ends as **`partial`**, not `completed`, with the covered and missing `citation_ref`s and reasons delivered on both the REST run record and the SSE stream (`run.completed` + `evidence.coverage`).
6. A chat that names no document takes the old path: no document search, one model call.

And the rule that makes the rest worth anything: **when a requested source is missing, the ungrounded draft is not streamed.** A model that has been told "here is what I could not read" writes a better gap than a model that was never told.

## Verification, with the failures left in

| Check | Result |
| --- | --- |
| `AGCore` full `pytest` | 1 failed, **454 passed** — the failure (`test_r1_2_final_addendum`) reproduces on the base commit |
| `AGTools` full `pytest` | 2 failed, **98 passed** — both failures (`test_root_page` wording, external search) reproduce on the base commit; all 57 R21 knowledge tests pass |
| `AGCore/tests/test_r21_unified_references.py` | **9 / 9** — mixed PDF citations, `partial` with reasons, no search for a plain chat, contract and budget units, permission isolation |
| Existing R2/R2.1 regressions | 17 integration cases + 21 federation/conformance cases pass |
| Gateway capabilities | **14 / 14**; the existing gateway tests stay at the same 9 failures they have on the base snapshot |
| HD2AI client | `node --test tests/knowledge-client.test.mjs` **6 / 6**, `npx tsc -b` clean |
| Cross-service smoke over real HTTP | **12 / 12** — real uvicorn for AGTools, called by AGCore's provider: manifest → read-inline → upload → search → validate |
| Acceptance scenarios A–I | every one run on files generated by `python-docx`, `openpyxl`, `python-pptx` and PyMuPDF; mocks only at the HTTP boundary |

The failures in rows one and two are the reason the table is not a green wall. A pre-existing failure inherited from the base commit is not this branch's defect, and it is also not this branch's pass. Recording it as "1 failed, 454 passed" costs one line of awkwardness and buys the reader the ability to trust the other rows.

## What is not verified

Four things, stated rather than smoothed over:

- **A real model answered nothing here.** The vision interface, the capability selection and the binding are tested; an actual image call through the Gateway to a model is an operational check that has not run yet.
- **Linux x86_64 / CPython 3.12 only.** ARM64 and Windows are "expected" because the wheels exist, not because anyone ran them.
- **The client has no UI yet.** `DocumentReference` reaches HD2AI as a typed module and a test file; the source panel that would let a reader pick a workspace file is R3 work. Today the user path is naming the file in the request.
- **Nothing is merged.** The whole branch set is a candidate for acceptance. Merging and deploying are a separate decision with its own gate.

## What I learned

- **A contract needs one machine-readable copy.** Two prose documents agree until they do not. One Python module imported by both services, plus a golden wire test, turned a review question into a failing test.
- **Coverage is a product feature, not telemetry.** `partial` exists so the reader can see the gap. If the client could not show which source was missing, the engine would be the only one who knew — which is the same as nobody.
- **Bounded enrichment is a budget question.** Unbounded retrying looks thorough and produces slow, expensive answers that still miss. Two attempts inside the same scope, with a named limit, is a decision someone can review.
- **Reserve the synthesis.** Tool output is seductive: it is real, cited and costs nothing to paste. Reserving a fifth of the input budget for the final answer is what stops a retrieval loop from eating the reasoning it was feeding.

The close record, the acceptance matrix and the contract text stay with the repositories (AGCore `docs/r21/`), and nothing described here is merged, tagged or deployed.
