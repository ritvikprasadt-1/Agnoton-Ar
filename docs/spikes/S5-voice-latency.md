# S5 — TTS real-time factor and streaming STT latency

**Status: NOT RUN** · Owner: Phase 3 · Blocks: TTS tier selection

## Question

Which TTS engine can run faster than real time on the target device, and how fast is streaming STT?

## Method

1. Synthesise 20 sentences (5–25 words) with Piper and Kokoro; measure audio duration vs wall time → RTF.
2. Measure time from end-of-speech to first audio on the cloud path and on-device.
3. Measure STT partial-result latency and final-result latency with VAD endpointing; include one Hindi sample.
4. Repeat with the screen off and with music playing (barge-in / echo cancellation).
5. Measure system TTS as the floor.

## Pass criteria

- Piper RTF ≤ 0.5 on mid-range; Kokoro selected only where RTF ≤ 0.9.
- End of speech → first audio ≤ 1.5 s on the cloud path; ≤ 2.5 s on-device.
- Barge-in stops audio within 250 ms without a feedback loop.
- Hindi STT word error rate recorded (no target fixed yet; used to decide launch languages).

## Record

| Engine | Device | RTF | TTFA cloud | TTFA on-device | Verdict |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | not run |
