# Shared UI/runtime handoff

S2 handoff agreed: Sohaila confirmed Myra’s review and agreement on December 5, 2026. The settings/preference/subscription integration is implemented. Existing read-only clients remain compatible; new capabilities are optional additive methods. See [s2-verification.md](s2-verification.md) for exact APIs, limits, evidence and the pending installed-Chrome checklist.

## Ownership and transport

- The adapter owns page selectors, initial baseline, workload classification and lifecycle signals. Content scripts derive no backend energy information.
- Background owns validated events, session/tab identity from the sender, consent, serialized accounting/storage, and production settings writes.
- UI reads `SessionSummary` and `SproutSettings` through `PlatformClient`. The companion mounts exactly once in `#sprout-extension-root` with Shadow DOM styling. Page adapter callbacks remain in the adapter bootstrap.
- Real observation requires both `enabled` and `onboardingCompleted`. Pause interrupts active tracking, then resume establishes a fresh baseline. UI must await successful background responses before presenting persisted enablement.
- Keep `GET_SUMMARY` and `GET_SETTINGS` compatible. Implemented additive messages: `UPDATE_SETTINGS` with an allowlisted patch, `CLEAR_LOCAL_DATA`, `RESET_EXTENSION`, `GET_PET_PREFERENCES`, `UPDATE_PET_PREFERENCES`, and snapshot subscriptions via the `sprout.runtime.v1` port. Retain schema version, correlation ID, structured errors, and sender validation. Settings changes must reach all content scripts so the adapter’s enablement changes immediately.
- Subscribe through runtime ports with an initial snapshot; broadcast committed summaries/settings after writes. UI disconnects on unmount; reconnect returns a fresh snapshot. Mark observation unavailable on connection failure and preserve prior recorded totals. No polling is needed.

## Pet preferences

The existing prototype uses `sprout.petPreferences.v1` in extension local storage for name, coat, accessory and normalized viewport position. This is separate from activity records. Writes now run behind the background API: the existing key is retained, legacy values are normalized, and allowlisted partial patches are serialized against the latest stored preferences so unrelated tab edits survive. Keep appearance when clearing activity; a full reset may clear both. The preview’s localStorage is separate from extension storage.

## Coverage and status

`estimatedWh: null` means no available numeric estimate; zero is valid only under known coverage. Interrupted/unknown/unsupported counts remain visible. A visible model label does not identify backend routing. The current adapter deliberately keeps its text profile unvalidated; do not enable a validated profile merely to make the demo pass.

## S3 rehearsal implemented on this branch

The packaged extension page `popup.html?rehearsal` is explicitly a Demo rehearsal; the normal toolbar popup is the product summary UI. `start`, `complete`, `replay`, and `reset` send strict `REHEARSAL` requests to the service worker. The worker serializes mutations to `chrome.storage.session` under `sprout.demo.rehearsal.v1`, applies metadata-only events, and replies with a `demo: true` summary. Completed event IDs and terminal attempts are deduplicated. The companion receives this summary through the existing mock `PlatformClient` boundary and renders it with Demo labeling.

Only the packaged `popup.html` extension page may access this transport; content-script/tab senders cannot mutate the rehearsal ledger. Browser preview uses an in-memory reducer and says so. No simulated events enter production totals or enable live observation. Session storage survives worker suspension and clears with the browser session. The rehearsal is bounded to 100 attempts and has a reset action.

## Rehearsal checklist

1. Run `npm ci` and `npm run check`, then load/reload `dist` as an unpacked Chrome extension.
2. Open the extension URL for `popup.html?rehearsal` in an extension page (get the extension ID from chrome://extensions). Confirm **Demo** and **Background worker rehearsal**. The ordinary toolbar popup opens the product summary instead.
3. Reset, then Start: generation becomes generating; energy stays 0 Wh.
4. Complete: one completion and 0.3 Wh appear in the popup and companion panel.
5. Replay several times: the count remains one and the value remains 0.3 Wh.
6. Start and Complete again: two completions and 0.6 Wh appear.
7. Close/reopen the popup, then Replay: the background summary returns the stored demo ledger. Reset returns it to zero.
8. Open ChatGPT: real observation stays disabled and the demo ledger is not included in that tab’s summary.

Automated reducer/transport tests cover the accounting and sender boundary. This checklist still requires an installed-Chrome rehearsal; browser preview alone cannot verify extension messaging.

## Remaining shared work

S2 agreement and technical integration are complete; installed-Chrome multi-tab verification remains pending. Production activity accounting, active-tab session lookup and real-record deletion reconciliation remain separate A2/A3/A4 work. S3’s synthetic path is implemented here, but the installed-Chrome rehearsal is pending. Full A3 production accounting (retention, local dates, tab sessions, crash recovery, unsupported coverage and multi-tab writes) is still Builder A’s milestone. The rehearsal reducer is deliberately separate and is not a replacement for that implementation.
