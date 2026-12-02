# ADR 0006 — Voice quality is selected by measurement, not by hope

Date: 2026-12-02 · Status: accepted (pending S5)

## Context

TTS engines vary by an order of magnitude across devices. Kokoro sounds better but may run slower than real
time on a mid-range phone; Piper is fast but plainer; the system engine is always present and always mediocre.
Wake word must accept a user-chosen nickname, including Hindi-style names, without retraining.

## Decision

- **KWS:** sherpa-onnx open-vocabulary keyword spotting, duty-cycled, with an enrolment flow (type the name, say
  it three times, tune sensitivity against a false-trigger test). Fallbacks: hold the orb, assistant gesture or
  role, Quick Settings tile.
- **STT:** sherpa-onnx streaming (or whisper.cpp tiny/base) with VAD endpointing; `SpeechRecognizer` as fallback.
- **TTS:** measure real-time factor at first run. Piper by default; Kokoro only where RTF < 1; system TTS as the
  floor. Stream sentence by sentence, pre-synthesise stock phrases, support barge-in with echo cancellation.

## Consequences

- Voice never crashes on a weak device; it degrades audibly rather than silently.
- The prototype's browser voice validates the interaction, not the latency budget — S5 owns those numbers.
- Every chosen voice model needs a licence check for commercial use before shipping.
