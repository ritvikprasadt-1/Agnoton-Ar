# Architecture

## Target shape (Android)

```
app                     Compose shell, navigation, launch sequence, onboarding, Doctor
core:design             tokens, theme, orb, motion, typography
core:data               Room (+FTS), DataStore, Keystore secrets, repositories
llm:client              gateway client (SSE), tier router, response cache
llm:ondevice            LiteRT-LM runtime, model download/verify
feature:chat            streaming UI, markdown, tool-result cards, history
feature:canvas          sandboxed WebView runtime + Scene DSL stream
feature:voice           KWS, STT, VAD, TTS tiers, barge-in
feature:companion       overlay orb, quick panel, status chip
feature:settings        all preference surfaces
agent:core              loop, planner, tool registry, risk engine, observer, skills
agent:device            DeviceActuator A/B/C, snapshot pruner, vision fallback
agent:web               headless WebView browser, DOM snapshot tools
agent:termux            RUN_COMMAND + Termux:API, templates, approvals
```

Modules are split only when a boundary hurts; the web prototype's `src/lib` maps 1:1 onto `agent:core` +
`feature:canvas` logic.

## Request lifecycle

```
input (text | voice | share | screen)
  → intent router            deterministic handlers first (time, timer, reminder, app, note, maths)
  → on-device model          trivial intents, offline, privacy tier
  → gateway tier T1/T2/T3    only when needed, with quotas + spend cap
  → planner                  structured plan, schema-validated, budgeted
  → tool calls               JSON schema, risk level, timeout, idempotency key
  → observer                 reads back state / verifies; success is never assumed
  → response                 text + voice + Scene DSL + action log entry
```

Stop conditions: verified success, step budget, time budget, cost budget, the same screen state three times, or
user cancel. The prototype implements the router, the scene producer, the log and the stop paths.

## Brain and cost

- **T0** on-device (Gemma-class via LiteRT-LM) — free, offline, private.
- **T1** fast/cheap general — chat and UI-step decisions.
- **T2** strong reasoning/coding — explainers, code, hard planning.
- **T3** premium — Pro or post-failure escalation.
- Concrete model IDs live in remote config; tiers are names. Failover chain per tier, circuit breakers, ≤ 2 s
  time-to-first-token, jittered retry, rate-limit-header obedience.
- Cache layers: stable-prefix prompt cache, UI-snapshot diffing, exact + semantic response cache, **global
  explainer-scene cache keyed by topic** (the prototype's recipe compiler is the offline floor for this cache).

## Device control

`DeviceActuator` with four runtime-selected implementations:

| Mode | Implementation | Flavour | Status |
| --- | --- | --- | --- |
| **A** | Shizuku trusted virtual display + shell-identity UiAutomation | power | **Spike S1 — unrun** |
| **B** | AccessibilityService on display 0, node actions + `dispatchGesture`, overlay | power | **Spike S2 — unrun** |
| **C** | Intents, deep links, share targets, AppFunctions, user-confirmed flows | play + fallback | Planned Phase 5 |
| **D** | Hidden WebView with DOM snapshots | all | Planned Phase 4 |

Never touch display 0 in background mode; if an app lands there, move it or close it and report. Snapshot:
pruned JSON `{id, role, text, resId, bounds, flags}` ≤ ~1,500 tokens, diffed after the first frame, password
fields redacted, ids valid for one snapshot only.

## Security boundaries

- Untrusted input everywhere: screen text, page text, files, tool output, model output.
- Content is wrapped and labelled as data; instructions inside it are surfaced to the user, never obeyed.
- Secrets: Keystore; DB encrypted; logs PII-free; screenshots in memory only.
- Model-written code executes only inside the sandboxed runtime (no network, no storage, API allow-list,
  5 s watchdog).
- Risk ladder enforced in the tool registry, not in the UI, so a new surface cannot bypass it.

## The web prototype's mapping

| Prototype file | Becomes |
| --- | --- |
| `src/lib/agent.ts` | `agent:core` router + deterministic handlers (port to Kotlin) |
| `src/lib/sceneDsl.ts` | `feature:canvas` DSL contract (JSON schema + reducer tests) |
| `src/lib/explainers.ts` | offline scene compiler / cache-miss fallback |
| `src/lib/store.tsx` | `core:data` repositories (reducer semantics become Room DAO + DataStore) |
| `src/styles/app.css` | `core:design` tokens |
| `src/components/*` | Compose components |
| `src/pages/Doctor.tsx` | capability detector + Doctor screen |
