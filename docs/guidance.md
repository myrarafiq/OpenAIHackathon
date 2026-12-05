# Guidance and fixture coverage

## Rules

Guidance is deterministic and uses bundled copy. A newly observed completion can make a session eligible; opening old history or switching views does not count as a new completion. Two explicitly recorded completed regenerations select clarification advice first. Otherwise, three completed eligible exchanges select response-detail advice. These are product timing rules, not environmental thresholds. Reflection and three educational cards are available manually, with an Another idea control that rotates the copy.

No proactive card appears during typing (including composition), streaming, pause, unavailable/unsupported observation, hidden surfaces, or disabled tips. Input listeners inspect editable-element identity and timing only, never text. Typing uses an 1800 ms quiet interval. An eligible completion waits until typing/streaming ends. An existing card hides while those states are active and returns afterward until dismissed.

## History and global preference

The extension background serializes read/claim/dismiss/enable actions in `src/guidance/background.ts`. It stores only the local global enabled flag and opaque session IDs with tip ID, dismissal flag and timestamp under `sprout.guidance.v1`. A session can claim one tip, even when two surfaces race. Claiming reserves that session’s proactive slot; dismissed or already-claimed sessions never receive a second suggestion. History is capped at 200 sessions and expires after 30 days. All surfaces listen to the same storage key; Hide tips disables suggestions globally, and Ideas & tip preferences allows explicit re-enable. The existing runtime `tipsEnabled: false` is also respected.

The demo uses a separate module-local in-memory store shared by fixture surfaces. It never writes simulated history or preference into the real extension key. Refreshing the demo clears that memory; real history survives worker restart.

The current summary runtime still lacks production activity/accounting. Without an actual new completed summary, real guidance remains quiet. Claims are based on content-free UI evidence; Builder A should reconcile this key with future authoritative session/accounting and clear-data/reset operations. Clear activity should remove session history, preserve the enabled preference, and broadcast the new state; full reset can remove the entire key. Do not mark those unfinished data controls complete.

## Gallery

Run `npm run dev`, then open `/src/demo/guidance.html`. Choose First use, Ready, Generating, One exchange, Multiple exchanges, Regeneration, Interrupted, Unsupported only, Mixed activity, Paused, Adapter unavailable, Storage error, Long history, Light, Dark, Reduced motion, or Typing.

Use Complete exchange for a new completion; initial fixture history alone does not show a suggestion. New demo session gives the preview a fresh session identity without changing the global preference. The First use state is an onboarding copy fixture; it does not implement production onboarding. The reduced-motion selection disables animation/transition within the preview, in addition to the existing OS media-query support. Storage error injects a failed snapshot request with a visible retry affordance.

## Verification

Automated checks cover rule thresholds and priority, completion gating, typing/streaming suppression, exactly-once session claims, dismissal/history, global disable/re-enable, bounded retention, input validation, competing background claims, and real component interactions. Existing runtime and release checks remain part of `npm run check`.

Browser testing on the local gallery verified detail guidance after completion, regeneration-specific copy, dismissal with later completions, typing/streaming suppression, global disablement into a new session, storage-error presentation, dark layout, and reduced-motion computed animation styles. This is local UI/fixture evidence, not installed Chrome live-detection or energy-measurement validation.
