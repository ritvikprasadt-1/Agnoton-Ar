# Audit — Phase 0

Status: **partial.** The reference material the master prompt refers to (`/reference`: the prototype and video
notes) was **not present in this checkout or supplied with the build request**. What follows is therefore an
audit of the empty repository plus the five known prototype failures named in §10 of the master prompt, and the
decisions taken for this build. Nothing here is a claim about code that was never seen.

## What existed

- A single commit, `29eb5ef Initial commit`, containing only `README.md` (stub) and the uploaded master prompt.
- No Android project, no Gradle files, no `/reference` directory, no video notes, no assets.

## Known failures from the prototype (§10) and how each is handled

| # | Reported failure | Root cause per prompt (§10) | Mitigation in this build | Verifiable now? |
| --- | --- | --- | --- | --- |
| 1 | API key and settings had to be re-entered | Not persisted with Keystore-backed encryption | Settings are a single typed object persisted on every change, hydrated on boot, and version-tolerant (`loadState` merges defaults). The Android plan requires EncryptedSharedPreferences/DataStore + Keystore, with a kill-and-restart test. | Persistence: **yes**, tested (`store.test.ts`, manual reload). Keystore: **no**, Android-only. |
| 2 | Cards got stuck or would not close | Multiple sources of UI truth | One reducer owns state; the approval card derives from the action log and disappears when the log entry resolves. Companion panel has explicit close, outside-navigation close, and Escape-free dismissal. | **Yes** — `store.test.ts` resolves a pending action; smoke test opens/closes the panel. |
| 3 | Could not open apps or enter data | Missing `<queries>`, no intent fallbacks | Router resolves a package map and proves intent-level resolution, then **says it cannot launch** in a browser. Android plan: `<queries>` block, PackageManager + deep links + intent fallbacks, set-text through the actuator ladder. | Resolution: **yes**. Launch: **no** (browser). |
| 4 | Visuals worked for one topic only | No general scene language | Scene DSL v1 + 11 parametric recipes + 20-prompt acceptance suite. The renderer is topic-agnostic. | **Yes** — 20 topic tests. |
| 5 | No launch animation | Missing branded splash | Launch sequence: the core ignites, the app resolves out of black; honours Reduce Motion and is skippable by timing. | **Yes** — visible on load; respects `data-motion`. |

## What to keep from this build

- Design tokens and the component vocabulary (orb, chip, card, approval, composer, stage).
- Scene DSL v1 and its validator — this is the contract the model will stream into.
- The parametric scene compiler as the offline floor / cache-miss fallback.
- The deterministic intent router and its arithmetic parser (never trust model maths).
- Risk ladder and action log shape (`L0`–`L3`, `leftDevice`, `status`).
- Honesty patterns: brain badge, "not available in this preview" copy, Doctor that probes instead of assuming.

## What must be rebuilt for Android

- UI in Compose Material 3 (the token names and values port directly).
- Canvas in a sandboxed WebView with a strict CSP and no network — the same DSL and renderer, bundled offline.
- Storage in Room + FTS; settings in DataStore with Keystore encryption.
- Voice: sherpa-onnx KWS/STT and tiered TTS; browser Web Speech is not representative of latency.
- Device control behind `DeviceActuator` (see `decisions/0005`), chosen at runtime.

## Open questions for the owner

1. Confirm `power` and `play` build distribution targets (F-Droid vs direct APK vs Play internal track).
2. Approve the gateway hosting choice (Cloudflare Workers free tier first) and who holds the provider accounts.
3. Approve the on-device model licence path (Gemma Terms) before any download flow ships.
4. Supply the `/reference` prototype and video notes for a real Phase 0 audit.
