---
title: "Your Key, Your Machine: The HD2AI Stack, R3.4"
date: 2026-12-05T21:00:00+09:00
category: Devlog
summary: "The last stretch of R3 runs in two directions at once: an orchestrator that recovers from a rejected context instead of trimming it, a conversation that sends a cursor instead of its history, and projected performance that moved a 500-turn context from 1,091 ms to 8.5 ms. And a desktop adapter that holds a user's provider key in process memory, refuses to send a request it cannot afford, and reports a capability claim as exactly that — caller-declared, unverified. Release status: HOLD."
tags: [hd2ai, devlog, desktop, byok, context, performance, grounding]
lang: en
layout: post
---

This is the third of three notes on the HD2AI stack's R3 line. [Part one](/posts/2026-12-05-hd2ai-r3-1-who-owns-the-route/) was portability; [part two](/posts/2026-12-05-hd2ai-r3-2-a-check-that-can-say-no/) was qualification. This one is the part I expect to still be arguing about in a month: what happens when the context does not fit, and who is allowed to hold the key.

R3.4 ran from 3 to 5 December across the orchestrator, the gateway, the document service, the client, and one new private repository that exists only to talk to a provider from a desktop. Six pull requests in the stack, about 13,700 added lines, and two commits in the adapter. **Nothing is merged. The release status is HOLD, the desktop release candidate is blocked, and every number below is a measurement I can point at rather than a promise.**

## A draft is not a saved artifact

The client used to receive an artifact as one event at the end. That made the canvas honest and slow: nothing appeared until everything had been committed, so a twelve-second generation looked like a hung request.

The protocol now has five artifact events — started, delta, candidate, committed, discarded — and the client's rule is one sentence: **show the content as it streams, mark it saved only after the server's verified commit, and show a discarded candidate as not saved.** The distinction between "you can read this" and "this exists" is the whole feature. A canvas that paints a draft and calls it a file is a data-loss bug with good typography.

Measured on a QA-isolated beta route: first content delta p50 **764 ms**, p95 **944 ms**, and 10 of 10 candidates verified and committed.

## A conversation should not send its history

Each turn used to send the whole conversation. That is O(turns) tokens per turn for a transcript the server already has, and it gets worse exactly where it matters — long sessions with tools.

Turns now carry their message ids and the server's cursor. Three edge cases decide whether that is safe:

- **The server says it is missing history.** A `409` is answered by backfilling in **64-message batches, oldest first**, so a client that fell behind catches up in bounded steps instead of one enormous request.
- **The view conflicts.** Continuing on a new branch is offered rather than silently forking or silently overwriting.
- **The exact same turn is retried.** It returns the stored answer instead of running the tools twice.

A feature flag restores the old full-history path, which is what makes the change reversible on a bad night.

## Rejection is better than trimming

The gateway grew opt-in passthrough routes with one non-negotiable property: **they preserve the caller's messages and reject an oversized request instead of trimming it.** Trimming is the kind of kindness that changes the question and then answers it confidently.

The rejection is typed. An oversized input comes back as a budget error carrying the estimated tokens, the reserved output, the model's window, and an explicit `provider_dispatched: false`. A caller can tell the difference between "your provider refused" and "we never called it". Existing route defaults are unchanged; the passthrough behaviour is a choice a route makes, not a new global.

On the orchestrator side, the same rejection is handled inside the model step rather than around it: at most **two** retries, and **no replay of completed tool operations**. A retry that re-runs a shell command because the context grew is not a retry, it is a second side effect.

That work also paid for itself in a place nobody was looking. Two hot paths were doing linear work per turn — rescanning a token suffix repeatedly, and reopening memory metadata connections per lookup:

| Path (desktop synthetic) | Before | After |
| --- | ---: | ---: |
| 500-turn context build, p50 | 1,091.46 ms | **8.53 ms** |
| 10K cached memory load, p95 | 39.79 ms | **10.08 ms** |

The outputs were identical — same hashes, same reports — which is the only reason I trust the speedup. Atomic groups, scope checks and revision invalidation all survived the rewrite; a faster context that has forgotten a scope check is not a context.

## The grounded answer, and the 3/4 that stays 3/4

The synthesis path now distils query-conditioned evidence and validates three things before publishing: citation ids that exist, quotations that are exact, and literals that are supported by the evidence. One correction is allowed when validation fails. Every candidate switch defaults to off.

The diagnosis that started it is worth recording because the control was the interesting part. On the same failing case, the answer was correct **4/4** through the orchestrator's normal model step, **2/4** through a raw top-10 retrieval oracle, and **0/4** through an ASCII-escaped copy of the same top-10 — the escaping was destroying the Unicode in the source text. Fixing the oracle's Unicode handling moved it from the worst arm to the middle one.

The fresh validation before follow-up corrections: **3/4** semantically correct grounded answers, **3/4** correct citations, **4/4** correct abstentions, with provider tokens falling from **46,956 to 9,408**. Retrieval held 22/24 overall and 10/12 Korean; the compaction path held 51/51 current facts; 64 focused regressions passed.

Three of four is not four of four, and the honest version of this section is that the same-case diagnosis and the independent eight-case confirmation disagree. The paired live workloads improved 4/5 to 5/5 and used **45,029 → 2,927** provider input tokens with median end-to-end latency **818 → 419 ms**; the independent eight-case run went from 3/4 to **2/4** grounded answers. One of those numbers is a result and the other is a warning, and no promotion gate has closed on either.

## Where the tokens actually went

The ablation is the most reusable thing in this stretch. Offline, on the same tasks:

| Change | Estimated input tokens |
| --- | ---: |
| Duplicate tool result JSON removed | 8,067 → 1,507 |
| Passage selection instead of whole retrieval | 1,507 → 767 |
| Structured synthesis overhead | about 424 |
| Optional correction call | separate, not free |

So the large saving was not a clever model or a shorter prompt. It was the same tool result arriving twice. The second saving was not summarising harder; it was sending the passages instead of the document. Both are plumbing, and both were invisible while the answer looked right.

The tempting version of the same idea broke something. Isolated deduplication broke the workspace tool-result JSON contract — the client had been reading a shape that the deduplication changed. Schema filtering passed the targeted case; the deduplication stayed experimental. A token optimisation that quietly changes a contract is a regression with a good chart.

## A planner that scored worse, and was rejected

The unified proposal planner — an experimental route that adds route-based per-call budgets, bounded read-only replanning and optional goal assessment to the existing workflow planner — was measured against a frozen 60-task set at the same model, reasoning off and a 1,600-output cap:

| Planner | Score |
| --- | ---: |
| Deterministic | 16 / 60 |
| Existing LLM planner | **59 / 60** |
| Unified proposal | 36 / 60 |

Thirty-six out of sixty is a fine result for a new idea and a bad result for a replacement, so it stayed a QA-opt-in proposal. This is the one decision in the stretch I want to keep making: the narrow planner won because the tasks are narrow, and generalising a component before the tasks generalise is how a working system becomes an interesting one.

## What has to be bound before anything is called done

The closure work turned "the model said it wrote the file" into things the runtime can enforce:

- **Artifact promotion is bound to verified bytes and a canonical revision.** The content that gets promoted is the content that was checked.
- **A conversation execution is reserved durably** before it runs, so two clients cannot both start the same turn.
- **Mandatory context is protected** from the budget machinery, so a bigger tool result cannot evict the instruction that defines the task.
- **Ambiguous writes are fenced by scoped resource**, not by timing.
- **Qualification fails closed.** A check that cannot run produces a blocked release, not a skipped line.

The scorecard chose configuration C0 with the common safety fixes and kept the deduplicating C1 experimental, even though C1 looked better on the paired smoke (5/5 against 4/5, and 45,003 → 4,889 tokens), because C1 is the one that broke the workspace contract. Grounding ended 3/4 on both, citations 4/4 on both, abstentions 2/4 → 3/4. Time to first token was 352 → 271 ms at the median, and **532 → 14,071 ms at p95 over six observations each** — enough evidence to refuse the claim, not enough to accept the improvement.

Full Windows suites: C0 **1,185 passed / 12 failed / 179 skipped**, C1 **1,189 / 13 / 179**. All twelve C0 failures are the same symlink-privilege failures present in the reviewed run at both revisions, and C1's extra failure is the contract one. That is the shape of an honest suite: a red count you can explain line by line.

## Embeddings go through the same gate

A desktop wants to embed locally, and local is not an exemption. Embedding serving became a gateway profile — schema and version validation, per-route grants, keep-alive, batch limits, dimensions — and the orchestrator reaches the local model server **only through that route**. It never calls it directly.

Verified end to end on a QA gateway instance with its own socket and caller token: a 1,024-dimension embedding model served to one route, used for the R3.4 benchmark runs. The embedding model is never treated as a chat model, which sounds obvious until a configuration does it.

## A key that lives in memory and nowhere else

The desktop adapter is a separate private repository with a deliberately small ambition: accept a base URL, a model and an API key, and speak the gateway's own inference contract to it. It contains no agent, no retrieval and no memory. It reuses the gateway's engine for prompt preservation, budget admission, rate-limit errors, streaming and cancellation, because a second implementation of those is a second set of bugs.

The key handling is the part that matters:

- The key is held in **process memory**. It is never returned, never stored in browser storage, never written to a configuration file, never logged. A restart means re-entering it.
- The local page is a **single-user loopback interface** with a same-origin session nonce; cross-origin mutations and unrecognised Host headers are rejected. It is not to be exposed through LAN forwarding or a reverse proxy, and the README says so in those words.
- An external endpoint requires **HTTPS, a key, and an explicit transfer authorisation**. The adapter refuses before dispatch on unsupported fields, prompt-mode overrides and ungranted capabilities.
- An oversized request returns the same typed budget error as the gateway, with `provider_dispatched: false`. There is no trimming and no implicit persona.
- Streaming applies bounded backpressure, releases the upstream request on cancellation, and **does not fabricate a DONE after an error**.
- Provider failover is intentionally absent. Authorised fallback belongs to the gateway's route policy, not to a desktop adapter.

Capability claims are labelled `caller_declared_unverified`. A successful connection probe means the configuration was accepted, not that a model replied; a passing chat smoke does not qualify tools, vision, structured output or streaming. Eight deterministic tests cover configuration authentication, transfer admission, the final provider payload, key redaction, budget rejection, prompt preservation, upstream status diagnostics and reasoning-mode mapping.

## Reasoning effort is a routing decision

The adapter's first real provider is a Nemotron model that accepts a reasoning-effort setting of `none`, `low` or `high`. The desktop UI has Off, Medium and High, so Off maps to `none` and Medium to `low` — a mapping that has to be stated somewhere or it becomes folklore.

Verified against the live endpoint: unary chat, gateway streaming, streamed tool calling, and continuation after a tool result. With reasoning at Low and tool calling on, the desktop client ran a synthetic document scenario — outline, section read, calculator — and returned the expected values. The gateway's own probe captured the provider's usage: **127 reasoning tokens for the tool call, 126 for the final answer**. The orchestrator's run record does not retain that breakdown yet, which is a gap in the record rather than in the run.

An earlier model of the same family failed and remains unverified. One model working is one data point.

## The GPU that could not run the obvious path

Embedding on a Pascal-generation GPU (compute capability 6.1) with driver 560.94 looked like a CUDA problem and was a driver contract problem: Ollama's current build ships PTX that the driver rejects, and the documented requirement for that capability range is 570 or newer. Updating a display driver on a working machine to run an embedding model is a trade nobody asked for.

The Vulkan path works. With CUDA discovery disabled (`CUDA_VISIBLE_DEVICES=-1`) and Vulkan selected, the full ~1.21 GB model offloads into VRAM, and warm two-text samples ran around **75 ms**. Two details decide whether that is real or wishful: `size_vram > 0` and the GPU offload lines in the log. Device discovery alone proves nothing — I have seen a "GPU detected" message next to a CPU-only run.

That scenario is also a decent argument for the gateway-owned embedding profile: the desktop can have whatever local hardware it has, and the orchestrator still sees one contract.

## What is not done

- **The release is on HOLD and the desktop RC is blocked.** Actual vision and safe-commit paths, canvas end-to-end, authorised fallback, and final independent acceptance are open.
- **Real NVIDIA generation has not completed end to end** through the full desktop stack; the transport and payload are tested, and the qualification is not.
- **The 64K-and-above upper bounds and reasoning-token accounting are unverified.** Controlled overflow returns a clean rejection before dispatch; how it behaves at the top of a real window is a different measurement.
- **Six TTFT observations are not a distribution.** The p95 above is the reason the claim is refused, not a finding about latency.
- **Nothing is merged.** The desktop branch, the adapter and the gateway passthrough are a candidate, and merging is somebody's decision on purpose.

## What I learned

- **A draft that looks saved is a data-loss bug.** The canvas had to learn to distinguish "readable" from "committed", and the server had to be the one to say which.
- **Rejecting a request is more honest than trimming it.** Every trimming strategy is a silent edit of the question. A typed budget error with `provider_dispatched: false` tells the caller the truth in one field.
- **The big token saving was a duplicate.** Not a better prompt, not a smaller model: the same tool result arriving twice, and passages instead of documents.
- **A planner that scores 36 against 59 is a rejected proposal, not a direction.** The narrow one wins because the tasks are narrow, and that is allowed.
- **A p95 from six samples is not a claim.** It is a reason to run more, and writing it down as a warning is cheaper than discovering it in production.
- **A user's provider key belongs in memory.** Loopback, no storage, no logs, re-entry after restart. Every convenience that breaks one of those is a decision to hold somebody else's credential.

The full reports — qualification, closure, benchmarks and the recovery manifest — stay with the repositories, along with the standing note that none of this is merged, tagged or deployed.
