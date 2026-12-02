# ADR 0004 — No provider keys in the client; cloud access via a gateway

Date: 2026-12-02 · Status: accepted

## Context

Shipping a provider key in an APK guarantees it is extracted. Requiring users to bring their own key breaks the
“free to run, no API key needed” promise and puts billing and abuse on them.

## Decision

Cloud models are reachable only through the **Brain Gateway**: OpenAI-compatible `POST /v1/chat` with SSE,
`/v1/scene`, `/v1/plan`, `/v1/config`. Auth via device attestation where available plus a signed device token;
per-device and per-IP quotas surfaced as a daily “energy” budget; a hard spend cap that degrades to cheaper
tiers. Provider chain per tier with circuit breakers, ≤ 2 s TTFT, jittered retry, rate-limit-header obedience.
Concrete model IDs live in remote config. Bring-your-own-key is an advanced override stored in Keystore-backed
encrypted storage and must survive restarts.

## Consequences

- No secret in the binary; abuse is bounded server-side; models can change without an app update.
- The gateway is a service we must operate — free-tier first, provider-agnostic so it can move.
- The prototype therefore has no cloud path, and says so instead of faking answers.
