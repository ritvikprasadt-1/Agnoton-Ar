# S6 — WebView canvas runtime, 60 fps and MP4/GIF export

**Status: PARTIAL** · Owner: Phase 0/2

## Question

Can the scene runtime hold 60 fps in an Android WebView, and can MediaCodec-based export work?

## What has been measured (desktop browser, this workspace)

A frame-time probe runs on the Canvas screen and reports a live fps badge; the Doctor records a 500 ms sample.
Measured values are desktop-only and are **not** an Android WebView result. Scene sizes range from 12 to 60
elements across 11 recipes, drawn as SVG with spring transitions and CSS filter glows.

## What remains unrun

1. Bundle the same runtime in an Android WebView with `setBlockNetworkLoads(true)`, CSP denying all network,
   hardware acceleration on; render 3 hand-written scenes and record frame stats via `chrome://tracing` or
   `adb shell dumpsys gfxinfo`.
2. Export: capture frames with `WebView` draw + `MediaCodec` (H.264) and an animated GIF path; measure export
   time for 10 s of 1080p and verify audio-free playback.
3. Memory: confirm the scene graph stays under 80 MB for a 60-element scene after 100 scene switches.
4. Offline: airplane mode, cold start, cached scene renders from disk.

## Pass criteria

- ≥ 50 fps sustained on a mid-range phone with 20 elements animating; ≥ 30 fps with 60.
- First scene visible < 3 s after request from cache.
- 10 s 1080p MP4 export < 20 s, playable in the gallery; GIF < 8 MB.
- No WebView crash across 100 scene switches; memory stable.

## Record

| Device | Scene | fps | Export | Memory | Verdict |
| --- | --- | --- | --- | --- | --- |
| desktop (Chrome) | 20 recipes | measured live, not recorded | not run | not measured | partial |
| — | — | — | — | — | not run on Android |
