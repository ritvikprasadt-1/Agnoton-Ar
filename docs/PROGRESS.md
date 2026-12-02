# Progress

Last updated: 2 December 2026 · branch `arena/80460907-agnoton-ar`

## Done (this build)

- **Repo + toolchain:** Vite 6, React 18, TypeScript strict, Vitest 3, CI workflow (`npm ci` → build → test →
  secret scan → size report).
- **Design system:** full token layer (colour, type, radius, elevation, motion), dark/light, three accents,
  Space Grotesk / Inter / JetBrains Mono bundled locally, 48 dp targets, 200% text scale, Reduce Motion.
- **Shell:** rail + mobile tab bar, sticky top bar with live status chip (what it is looking at + brain badge),
  branded launch sequence.
- **Canvas:** 11 parametric recipes (physics, biology, economics, algorithms, history, ML, finance, climate,
  astronomy, transformer, generic), 20+ primitives, 3 scenes each, narration with word-sync, tap-to-ask,
  per-scene scrub, play/pause, PNG + SVG export, DSL inspector, sources panel, measured fps probe.
- **Scene DSL v1:** JSON Lines parser with strict validation, caps, path/colour restrictions, reducer with
  error reporting.
- **Deterministic router:** greeting, time, arithmetic (including “18% of 4,800”), reminders, timers, memory
  write/recall, app intents, web-search honesty, privacy, capabilities, unknown fallback.
- **Product surfaces:** Home (briefing, approvals, quick actions, capability ladder, stop-all), Chat (streaming,
  markdown, retry, stop, history with pin/rename/delete/search, inline canvas), Timeline (NL add, grouping,
  nudge toggle), Memory (categories, search, export, delete), Activity (risk log, filters, privacy dashboard),
  Settings (7 sections), Doctor (9 live probes), Onboarding (5 steps, real mic permission test).
- **Companion:** draggable orb with edge behaviour, five states, three looks, three sizes, quick panel, pending
  approvals, stop-all, restores on navigation.
- **Tests:** 89 passing across DSL, router, explainers (20-prompt suite), store, and app smoke tests.
- **Docs:** README, AGENTS.md, AUDIT, ARCHITECTURE, 5 ADRs, 7 spike records, THIRD_PARTY_LICENSES, CI.

## Evidence

```
$ npm test
 ✓ src/__tests__/app.smoke.test.tsx (7 tests)
 ✓ src/lib/__tests__/explainers.test.tsx (44 tests)
 ✓ src/lib/__tests__/agent.test.ts (21 tests)
 ✓ src/lib/__tests__/sceneDsl.test.ts (11 tests)
 ✓ src/lib/__tests__/store.test.ts (8 tests)
 Test Files  5 passed (5)
      Tests  91 passed (91)

$ npm run build
 tsc -b && vite build → ✓ built in ~4s
```

Environment: Linux container, Node 22, Chromium engine not available (no screenshots). **No emulator, no
physical device, no JDK/Android SDK** in this workspace — so every Android claim is marked unverified and lives
in `docs/spikes/`. Desktop rendering verified through jsdom smoke tests plus the live dev server, not visually.

## Deliberate deviations from the master prompt

| Deviation | Why | Consequence |
| --- | --- | --- |
| Web prototype instead of a Kotlin/Compose shell | The workspace has no JDK, Android SDK or emulator, so an Android build could not be compiled, run or tested. Shipping unbuilt Kotlin would violate rule 3 (“never claim what you have not run”). | The port target is Compose; tokens and contracts are portable and documented. |
| Parametric scene compiler instead of model-streamed scenes | No gateway or model keys are available, and inventing one would be dishonest. | The DSL, validator and renderer are production-shaped; only the producer changes. |
| Simulated device actions, explicitly labelled | A browser cannot launch Android apps. | Every affected reply states the limitation and the real actuator path. |
| Browser Web Speech instead of sherpa-onnx/Piper | Native models cannot run here. | Voice UX is validated; latency and quality numbers are deferred to S3/S5. |
| No `/reference` audit | The directory was not supplied. | `AUDIT.md` audits the actual repository and maps §10 failures to mitigations. |

## Next

1. **Phase 0 completion:** run S1–S7 on hardware; fill PASS/FAIL with numbers.
2. **Phase 1:** Compose shell + `core:design` port, gateway v0 (streamed chat, config, quotas, spend cap,
   failover across two providers), client router, Keystore-backed settings, Doctor skeleton.
3. **Phase 2:** bundle this canvas runtime in a sandboxed WebView; replace the compiler with streamed DSL behind
   the same validator; add MathJax/KaTeX, Mermaid, plotter, MP4 export spike.
4. **Phase 3:** sherpa-onnx wake word + STT, tiered TTS, listening foreground service, narration sync.

## Known issues (prototype)

- Canvas export uses SVG → raster; fonts must be embedded for pixel-identical PNGs outside the browser.
- Speech narration depends on the browser's voice list; some voices fire no `boundary` events, in which case the
  word highlight falls back to the timer path only when TTS is disabled.
- The chat streaming loop is time-based, not token-based; it demonstrates the UX, not real model latency.
- History drawer on small screens closes on selection but has no focus trap yet (TalkBack pass pending).
- No persistence migration yet beyond "merge defaults"; a schema version field is planned.
- `date-fns` is installed but unused — remove before release.
