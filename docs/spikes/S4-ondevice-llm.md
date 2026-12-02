# S4 — On-device model through LiteRT-LM

**Status: NOT RUN** · Owner: Phase 3/7 · Blocks: offline chat tier

## Question

Is a Gemma-class model usable on the target phone for offline chat within RAM, thermal and latency budgets?

## Method

1. Load the model with LiteRT-LM; record cold load time and RSS.
2. Generate 20 prompts (short answer, 300-token answer, JSON tool call). Record tokens/s, first-token latency.
3. Run 10 minutes continuously; record package temperature, thermal-throttle events, battery delta.
4. Repeat at 4 GB / 6 GB / 8 GB RAM devices; confirm the capability gate refuses cleanly on the smallest.
5. Validate integrity-checked, resumable download and deletion.

## Pass criteria

- Cold load ≤ 8 s; ≥ 12 tokens/s on the target phone; RSS ≤ 1.8 GB.
- No thermal throttle inside a 5-minute task; battery ≤ 4% per 10 minutes of generation.
- Gates: devices below the measured threshold never attempt the load and never crash.
- Download resumes after a killed process and verifies a checksum.

## Record

| Device | RAM | Load s | tok/s | Peak RSS | Throttle | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | not run |
