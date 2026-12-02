# S3 — Wake word with sherpa-onnx keyword spotting

**Status: NOT RUN** · Owner: Phase 3 · Blocks: wake-word UX and default nickname

## Question

Does open-vocabulary KWS work for a user-chosen nickname, including a Hindi-style name, at an acceptable
false-trigger rate and battery cost?

## Method

1. Bundle sherpa-onnx KWS with the published English model. Confirm the licence for the model file.
2. Register two keywords: `AGNOTON` (English) and a Hindi-style nickname (e.g. `CHITRA`, `AGNI`), typed as
   token sequences. No retraining.
3. Enrolment: type the name, say it three times, store the tuned threshold.
4. 8-hour desk session per keyword with normal speech, TV audio and silence; count hits, misses and false
   triggers. Measure CPU time and battery delta.
5. Screen-off, battery saver, and with another audio app playing.

## Pass criteria

- Detection → listening feedback < 300 ms (p95).
- False triggers ≤ 1 per 4 hours of ordinary conversation; misses ≤ 10% at 2 m.
- Duty-cycled battery cost ≤ 3% per 8 hours on the target mid-range phone.
- Hindi-style nickname behaves within 25% of the English one, or the fallback UI is required.

## Record

| Keyword | Device | Hits /20 | Misses | False /8h | CPU | Battery /8h |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | not run |
