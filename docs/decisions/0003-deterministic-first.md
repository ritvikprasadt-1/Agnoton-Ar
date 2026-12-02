# ADR 0003 — Deterministic handlers before any model

Date: 2026-12-02 · Status: accepted

## Context

Most assistant requests are a small set of well-defined operations. Sending them to a model adds latency, cost,
privacy risk and a novel failure mode: confidently wrong arithmetic or a reminder at the wrong time.

## Decision

The router tries, in order: greeting/time, bounded arithmetic parser (no `eval`), reminder/timer parsing, memory
write/recall, app intent resolution, capability and privacy questions. Only then does it consider an explainer
or a model-backed path. Arithmetic and time are never delegated to a model. Every reply carries a badge naming
the brain that answered (`T0 · deterministic`, `T1`, `T2`, `stopped`).

## Consequences

- Instant answers that work offline and cost nothing.
- A small grammar to maintain, with tests for each intent and for honest fallbacks.
- The model is reserved for genuinely open-ended work, which is also where it is most worth paying for.
