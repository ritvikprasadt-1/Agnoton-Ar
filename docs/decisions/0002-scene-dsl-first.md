# ADR 0002 — Scene DSL first; the JS escape hatch is last resort

Date: 2026-12-02 · Status: accepted

## Context

Model-generated visuals can be produced as a constrained scene graph (DSL) or as arbitrary HTML/JS. Arbitrary
code gives unlimited expression and unlimited failure modes: fetch, crypto mining, infinite loops, exfiltration.
A DSL is cheap in tokens, streamable, validatable and renderable incrementally.

## Decision

The model streams **JSON Lines** operations (`scene`, `add`, `update`, `remove`, `camera`, `narrate`). Every line
is bounded and validated: 400 lines, 4,000 chars/line, 12 scenes, 80 elements/scene, whitelisted element types,
SVG colour strings only, restricted path grammar. Invalid lines are reported with a reason and skipped — never
executed, never silently dropped. A sandboxed JS escape hatch (iframe, no network/storage, allow-listed API,
5 s watchdog) is a later, gated addition for the rare case the DSL cannot express.

## Consequences

- Deterministic rendering, testable reducer, cacheable output, small tokens.
- The renderer is the same code path for model output and the offline compiler — one test suite covers both.
- Expression is bounded by the primitive set; new primitives are added deliberately, with tests.
