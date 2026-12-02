# S1 — Virtual display through Shizuku

**Status: NOT RUN** · Owner: Phase 0 · Blocks: actuator A

## Question

Can a background agent drive another app on a trusted virtual display without touching display 0?

## Why it is risky

Open-source implementations report that windows on private virtual displays are invisible to
`AccessibilityService.getWindowsOnAllDisplays()`, and that launching other apps onto a virtual display and
injecting input needs shell identity. If true, actuator A depends entirely on Shizuku, not Accessibility.

## Method

Devices: ≥ 2, different OEMs and Android versions (record exact model + build).

1. Install Shizuku, grant access via wireless debugging; confirm `Shizuku.checkSelfPermission()`.
2. Create a trusted virtual display through the Shizuku binder (`DisplayManager` via shell identity). Record the
   display id.
3. Launch Chrome: `am start --display <id> -a android.intent.action.VIEW -d https://example.com`.
4. Launch Settings the same way; confirm neither appears on display 0.
5. Inject a tap and a text entry targeted at the virtual display.
6. Read the UI tree through a shell-identity UiAutomation helper; count nodes and bytes.
7. Take a screenshot of the virtual display and confirm it is not black.
8. Repeat after reboot without re-authorising, to observe the failure mode.

## Pass criteria

- Chrome and Settings both run on the virtual display; display 0 unchanged (verified by screenshot before/after).
- Tap and text injection change the target app's state (verified by reading it back).
- UI tree is readable with ≥ 1 useful node per interactive control, under ~1,500 tokens after pruning.
- Failure after reboot is detectable and recoverable with a guided re-authorise flow.

## Record

| Device | Android | Launch | Input | UI read | Display 0 clean | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | not run |

## If it fails

Fall back to actuator D (headless WebView) plus C (intents) for background mode, and B (visible accessibility)
for app driving. Document what remains impossible in background mode.
