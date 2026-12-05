# Presentation send interaction

Build 3 starts at zero, with no preloaded activity. It counts trusted Send actions directly, rather than requiring a particular user-message DOM structure. Window capture handles pointerdown/click on an enabled Send button and plain Enter in an editable composer while Send is available. Pointer/key/click signals within 750 ms count once. Disabled, stop/voice controls, modifier keys, repeat, composition, and synthetic events are excluded. Paused observation excludes sends.

The live Chrome inspection showed a composer named Work with ChatGPT and a button named Send. The prior fixtures used classic ChatGPT composer IDs and user-message markers, which did not establish compatibility with this layout. Build 3 accepts editable composers without those IDs and Send buttons identified by their accessible label or exact button label. It never reads prompt or response contents or observes message history.

This is submission intent, not confirmed completion or actual electricity. A pointer press can count even if submission subsequently fails. Attachments, tools, and models are not classified. The 0.3 Wh coefficient is the bundled coarse proxy for a typical completed ordinary text exchange; applying it to Send actions is illustrative only. Production accounting and the production adapter are unchanged.

Totals stay in memory and reset on refresh. The popup has a separate zero snapshot; use the in-page panel for this interaction. Manual sample controls remain available under Session controls. No activity is persisted or transmitted.

Reload Sprout at chrome://extensions, refresh ChatGPT, and confirm Build 3 in the panel footer. Click Send: expect 0.3 Wh. A second send should show 0.6 Wh. Check Enter, Shift+Enter, pause, and rapid duplicate signals. Browser fixture success is not a substitute for checking the installed extension on ChatGPT.

Live Chrome check: Sohaila confirmed Build 3 changed from 0 Wh to 0.3 Wh after clicking Send on ChatGPT. This validates the in-page submission-action presentation; it does not validate completed-response accounting or popup synchronization.

## Deadline safety hardening

`feature/demo-send-safety` excludes Posie’s own Shadow DOM from submission observation, so companion controls cannot masquerade as ChatGPT sends. Enter requires a known ChatGPT composer anchor or an editable field sharing a form with an enabled Send control. Unrelated textareas no longer count just because a Send button exists elsewhere. Direct Send recognition and the 750 ms duplicate gate remain intact.

Reset now runs through the same serial queue as accepted sends: Reset finishes after earlier updates and before later ones, and a failed update does not prevent recovery. Local automated tests cover event isolation, keyboard scope, reset ordering and error recovery. Rebuild/reload the presentation extension before using the changes; installed Chrome checks remain separate from DOM tests.
