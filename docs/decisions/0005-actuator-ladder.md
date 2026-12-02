# ADR 0005 — Four actuators chosen at runtime, decided by spikes

Date: 2026-12-02 · Status: accepted (pending spike evidence)

## Context

Open-source agents report that windows on private virtual displays are hidden from
`AccessibilityService.getWindowsOnAllDisplays()`, that launching other apps onto a virtual display and injecting
input requires shell privileges (Shizuku or wireless ADB), and that Play prohibits autonomous
plan-and-execute use of the Accessibility API. Android 17 Advanced Protection can block the API entirely.

## Decision

A single `DeviceActuator` interface with four implementations selected by the capability detector:

- **A** Shizuku virtual display (power build) — background work while the user keeps the phone.
- **B** Accessibility on the main display with an overlay and pause/take-over (power build).
- **C** Intents, deep links, share targets, AppFunctions, user-confirmed flows (play build and universal fallback).
- **D** Headless WebView for every web task (all builds).

The user is told, in plain language, which mode is active and why. Display 0 is never touched in background
mode. Spike S1 must pass on at least three device/OS combinations before A becomes the default; until then, D and
C carry the product.

## Consequences

- No single platform trap can break the product; each failure falls down the ladder with an honest message.
- Two flavours with different capability surfaces, and a Doctor that must keep them explainable.
- Phase 5 cannot start until S1/S2 report PASS/FAIL with numbers.
