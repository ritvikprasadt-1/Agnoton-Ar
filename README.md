# Agnoton

**An autonomous personal agent that can show, do and stay.**

Agnoton explains anything with live animated scenes, operates your phone and the web on your behalf, and stays
around as a wake-word companion. Local-first, free to run, and honest about what it cannot do.

This repository is the **working prototype of the product surface and its deterministic core** — the design
system, the canvas + Scene DSL runtime, the intent router, memory/timeline/activity, the companion and the
trust model — plus the Android delivery plan and Phase 0 spike records from the master build prompt.

> **Honesty note.** The Android shell, wake word, on-device model and device actuators cannot run in a browser.
> They are not faked here: the app labels every simulated step, the Doctor reports missing capabilities, and the
> spike files say `NOT RUN` until someone runs them on hardware. See [What is real](#what-is-real).

---

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # 91 tests
npm run build   # typecheck + production bundle
```

No API key, no account, no network calls at runtime. State lives in `localStorage`.

---

## What is real

| Capability | Status in this build | Where |
| --- | --- | --- |
| Design system, tokens, dark/light, accents, motion | **Working** | `src/styles/app.css`, `src/components` |
| Branded launch sequence (core ignites) | **Working** | `src/App.tsx` |
| Scene DSL v1 — parse, validate, reduce | **Working, tested** | `src/lib/sceneDsl.ts` |
| Canvas: 11 parametric explainer recipes, 20+ primitives, tap-to-ask, PNG/SVG export, narration sync, measured fps | **Working** | `src/lib/explainers.ts`, `src/pages/Canvas.tsx` |
| Deterministic intent router (time, maths, reminders, timers, memory, app intents) | **Working, tested** | `src/lib/agent.ts` |
| Memory, timeline, activity log, privacy dashboard | **Working** | `src/pages` |
| Companion orb: drag, snap, states, quick panel, stop-all | **Working** | `src/components/Companion.tsx` |
| Voice input/output | **Working where the browser supports it** (Web Speech API); falls back to a **labelled demo transcript** | `src/lib/useVoice.ts` |
| "Do things on your phone" | **Simulated at the intent layer.** The router resolves packages and risk, but a browser cannot launch Android apps. Every such reply says so. | `src/lib/agent.ts` |
| Cloud brain / gateway | **Not present in the prototype.** Replies never invent web results; they explain the path. | — |
| Wake word, on-device LLM, Shizuku, Accessibility, Termux | **Not available.** Reported by Doctor as missing, not mocked. | `src/pages/Doctor.tsx` |

The canvas compiler is a **deterministic, offline scene generator**, not a model call. It is the same DSL the
model will stream in the shipped app, so the renderer, validator and acceptance suite carry over unchanged.

---

## The product

### Show
Ask *“explain how a transformer works”* and the canvas compiles a narrated, animated explainer. Scrub scenes,
tap any element to ask about it, change narration speed, export PNG/SVG. Eleven domain recipes (physics,
biology, economics, algorithms, history, chemistry-adjacent, ML, climate, finance, astronomy, generic) are
parametric — no screenshot-per-topic hardcoding.

### Do
The router recognises intents before any model is involved: time, arithmetic, reminders, timers, memory writes,
app launches, web lookups. Each reply carries a **brain badge** (`T0 · deterministic`, `T1`, `T2`) and each
action is written to the **Activity** log with a risk level (`L0`–`L3`) and whether it left the device.

### Stay
A living core orb floats above the app: idle, listening, thinking, acting, speaking. Drag it, it snaps to a
corner; tap for the quick panel; double-tap to ask about the screen. Stop-all is one tap — in the panel, on
Home, and in Activity.

### Trust
- Needs-you queue for anything outbound; approve once or always.
- Nothing is marked successful without a verification step in the shipped app.
- Privacy dashboard enumerates what left the device.
- The agent refuses OTPs, passwords, payment PINs and unwhitelisted banking apps by policy.

---

## Architecture (prototype)

```mermaid
flowchart LR
  UI[React shell<br/>Home · Chat · Canvas · Timeline · Memory · Activity] --> Store[Store reducer + localStorage]
  UI --> Voice[Web Speech<br/>STT/TTS]
  Chat[Chat] --> Router[Deterministic intent router]
  Router -->|explain| Compiler[Scene compiler<br/>11 recipes]
  Router -->|maths| Calc[Bounded arithmetic parser]
  Router -->|remind| Store
  Router -->|intent| Store
  Compiler --> DSL[Scene DSL v1]
  DSL --> Validator[Schema validation + caps]
  Validator --> SVG[SVG renderer + motion]
  Store --> Log[Action log · risk · left-device]
  UI --> Doctor[Doctor: real environment probes]
```

In the shipped Android app the same flow is: input → intent router → (deterministic handler | on-device model |
gateway) → planner → schema-validated tool calls → observer → response (text + voice + scene). See
`docs/ARCHITECTURE.md`.

### Scene DSL v1

The model streams JSON Lines; each line is bounded, validated and either applied or rejected with a reason.

```jsonl
{"op":"scene","id":"s1","title":"The heart pumps blood","camera":{"x":0,"y":0,"zoom":1}}
{"op":"add","sceneId":"s1","element":{"id":"heart","type":"path","d":"M0 0 C 40 -60 120 -60 160 0","stroke":"#2CFF9A"}}
{"op":"add","sceneId":"s1","element":{"id":"lbl1","type":"text","text":"Left ventricle","x":120,"y":40,"size":18}}
{"op":"animate","sceneId":"s1","target":"heart","kind":"draw"}   ← rejected: v1 renderer uses CSS transitions
{"op":"narrate","sceneId":"s1","text":"Each beat pushes blood into the aorta.","highlight":["heart","lbl1"]}
```

Limits: 400 lines, 4,000 chars/line, 12 scenes, 80 elements/scene, colour strings only, path data restricted to
SVG path commands. Anything else is an error surfaced to the caller — never silently dropped.

---

## Testing

91 tests across five suites:

- `sceneDsl.test.ts` — parsing, hostile input, caps, reducer ordering.
- `agent.test.ts` — arithmetic engine (no `eval`), percentage handling, time parsing, every intent, honest
  fallbacks, brain badges.
- `explainers.test.tsx` — the **20-prompt acceptance suite** across 20 domains: every topic compiles to ≥ 3
  readable scenes with unique ids and finite geometry, renders without throwing, and round-trips through the
  DSL validator.
- `store.test.ts` — title derivation, deletion invariants, settings merge, task patching, log cap.
- `app.smoke.test.tsx` — Home, Chat, Canvas, Settings (theme token actually changes), Timeline, Memory,
  Activity and the companion panel mount and respond.

```bash
npm test          # all suites
npm run build     # tsc -b && vite build
```

---

## Design

Dark-first true black with a luminous mint accent (lime and cyan alternatives), glass surfaces, a single living
core, Space Grotesk display + Inter UI + JetBrains Mono. Every colour, type style, radius, shadow and motion
value is a token in `src/styles/app.css`; features never hard-code them. Reduce Motion, 200% text scaling and
48 dp touch targets are wired in.

---

## Repository layout

```
src/
  components/   Orb, CanvasStage, Companion, Shell, ui primitives
  lib/          agent router, Scene DSL, explainer compiler, voice, store
  pages/        Home, Chat, Canvas, Timeline, Memory, Activity, Settings, Doctor, Onboarding
  styles/       tokens + all component styles
docs/
  AUDIT.md          reference audit (§10 prototype failures) — /reference was not provided
  PROGRESS.md       done / next / known issues
  ARCHITECTURE.md   Android module plan and request lifecycle
  decisions/        ADRs
  spikes/           S1–S7, each with status, method and pass criteria
.github/workflows/ci.yml
AGENTS.md             operating rules for anyone continuing the build
THIRD_PARTY_LICENSES.md
```

---

## Roadmap (from the master build prompt)

Phase 0 audit + spikes → 1 foundation & gateway → 2 canvas → 3 voice → 4 agent core/web/memory → 5 device
control → 6 companion & modes → 7 offline/Termux/builder → 8 extras & release.

This prototype front-loads the parts that survive the port: tokens, Scene DSL, router, trust model, and the
acceptance tests.

## Licence

Application code: MIT. Dependencies: permissive only (MIT/ISC/Apache-2.0/BSD) — see `THIRD_PARTY_LICENSES.md`.
Inspiration from Roamies (AGPL-3.0) is behavioural only; no code was copied.
