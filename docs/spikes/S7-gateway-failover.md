# S7 — Worker streaming proxy with failover

**Status: NOT RUN** · Owner: Phase 1 · Blocks: gateway v0

## Question

Can an edge Worker stream a completion to the client while failing over between two providers inside the
time-to-first-token budget?

## Method

1. Deploy a Worker with `POST /v1/chat` (SSE), `/v1/config`, `/v1/scene`, `/v1/plan` on a free tier.
2. Two providers behind tier T1, ordered. Start streaming from provider #1; inject a 3 s stall; confirm the
   worker switches to #2 within 2 s **before** any bytes are emitted to the client.
3. Verify: circuit breaker opens after N failures, retry uses jitter, `429` honouring of `Retry-After`.
4. Quotas: per-device token bucket, per-IP backstop, daily spend cap that downgrades tier instead of erroring.
5. Privacy: confirm a screen-text request cannot be routed to a training-enabled endpoint; confirm no raw prompts
   are logged by default.
6. Load: 50 concurrent streams on the free tier; observe cold starts and CPU time limits.

## Pass criteria

- p95 TTFT ≤ 2 s with failover; zero duplicated tokens after a switch.
- Spend cap stops at the set value within 60 s; users see a degraded tier, not an error.
- No prompt content in logs; provider keys only in Worker secrets.
- 50 concurrent streams without exceeding free-tier limits (or a documented upgrade threshold).

## Record

| Run | TTFT p50 | TTFT p95 | Failover | Cap | Notes |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | not run |
