# ADR 0001 — Build a verified web prototype before the Android shell

Date: 2026-12-02 · Status: accepted

## Context

The workspace has no JDK, Android SDK, emulator or physical device. The master prompt requires every slice to be
built, run and tested, and forbids claiming anything unverified. An Android project written here would be
uncompiled Kotlin whose correctness we could not demonstrate.

## Decision

Deliver the product surface and its deterministic core as a React + TypeScript prototype that runs and is
tested here, while the Android plan, contracts and spike procedures live in `docs/`. The port keeps the same
tokens, DSL, router semantics and test suite.

## Consequences

- We have real evidence (91 tests, production build, live dev server) instead of plausible Kotlin.
- Native capabilities remain unproven and are explicitly reported by the Doctor and marked `NOT RUN` in spikes.
- Phase 1 must port rather than extend; the porting map is in `docs/ARCHITECTURE.md`.
