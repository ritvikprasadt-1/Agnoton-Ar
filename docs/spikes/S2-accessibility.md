# S2 — AccessibilityService on the main display

**Status: NOT RUN** · Owner: Phase 0 · Blocks: actuator B

## Question

Is a visible, overlay-supervised Accessibility agent good enough for app tasks in the `power` build?

## Method

1. Register an AccessibilityService with `FLAG_RETRIEVE_INTERACTIVE_WINDOWS`, `canPerformGestures`,
   `canRetrieveWindowContent`. Record the event rate on a quiet screen.
2. Prune the node tree to `{id, role, text, resId, bounds, flags}`; measure token count on 5 representative
   screens (settings, chat, form, list, web view). Confirm password fields are redacted.
3. Act with node actions (`ACTION_CLICK`, `ACTION_SET_TEXT`) and with `dispatchGesture` where nodes are absent.
4. Verify after each action by re-reading the tree.
5. Turn on Android 17 Advanced Protection and repeat — record what breaks.
6. Run the TalkBack pass with the service enabled.

## Pass criteria

- Pruned snapshot ≤ ~1,500 tokens on all 5 screens; redaction holds for password fields.
- ≥ 80% of a 10-step scripted task completes with verification on each step.
- Advanced Protection mode produces a clear, user-facing explanation rather than silent failure.
- No jank above 2 dropped frames during snapshot+act cycles; battery impact measured over 1 hour.

## Record

| Device | Android | Snapshot tokens | Task success | Adv. Protection | Battery/h |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | not run |
