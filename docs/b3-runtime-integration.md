# B3 runtime integration handoff

## Current implementation and boundary

`feature/live-session-integration` is based on main commit ca3e7f8. Main still exposes only GET_SUMMARY and GET_SETTINGS; production observation/accounting is off. This branch implements the UI connection and working isolated mocks. It does not implement Builder A’s production storage, consent, event transport, or accounting.

Both popup and companion use `useRuntime`. The popup requests `active-tab` scope; the companion requests `sender-tab`. The UI sends no tab IDs or URLs. The background must resolve the active tab in the calling popup’s window (not a different Chrome window) or derive tab identity from the content-script sender. Outside supported tabs, return sessionId null while retaining daily totals. On tab activation/navigation, broadcast a new correctly scoped snapshot.

## Proposed additive protocol (Builder A review required)

Existing read-only requests remain compatible. Types are in `src/contracts/ui-runtime.ts`; the optional methods on PlatformClient permit fixture and older clients to continue working.

- GET_UI_CAPABILITIES → booleans for observationControl, subscriptions, activeTabSession, orderedAttempts. Advertise only implemented capabilities. The old worker's INVALID_MESSAGE response falls back to all false; a connection error remains a visible failure.
- GET_UI_SNAPSHOT with scope → `{ summary, settings, attempts? }`. Use the existing schemaVersion/requestId/ok response envelope.
- SET_OBSERVATION with enabled and scope → committed snapshot after a global pause/resume. UI changes state only on success. Require explicit completed onboarding before enabling. Pause must interrupt tracked attempts, resume must baseline, and all observing tabs must receive committed settings. Never use this request to bypass consent.
- Runtime port `sprout-ui-v1`: initial message `{ type: 'SUBSCRIBE_UI', schemaVersion: 1, scope }`. Background sends `{ type: 'UI_SNAPSHOT', snapshot }` initially and after commits/tab changes. The fresh initial port snapshot must include changes made between the earlier GET snapshot and subscription. Derive authority from the sender, validate all messages, and serialize writes in the background.
- UI disconnects cleanly on unmount. On connection loss it retains displayed totals and reports a disconnected status. Refresh reconnects and re-reads the snapshot. No polling loop is added.
- `attempts` uses content-free StoredAttempt metadata for the selected session only. Omitted means no ordered data is supplied; an empty list means there are no recorded attempts. UI sorts a copy by startedAt, shows the latest 12 with timestamps and explicit regeneration flags, and retains the grouped-count fallback for older summaries.

## Preview and automated verification

Run `npm run dev` and open `/popup.html` outside the extension. The Demo label remains visible. Pause/Resume operates on mock snapshots only. Switch demo chat publishes a new session with a regeneration record through the mock subscription; Session updates without refresh. The installed extension remains read only until Builder A implements and advertises the protocol above.

Tests cover legacy fallback, disconnected runtime failure, scoped requests without arbitrary tab IDs, demo consent gates, subscription/unsubscribe, mutation failure without false enabled-state changes, active session updates, chronological sorting, and regeneration labels.

## Installed Chrome checklist — pending

Chrome native automation timed out before a window could be inspected in this session. None of these checks is marked complete:

1. Load the release build; confirm the current read-only worker produces no console error and observation controls remain unavailable.
2. Once Builder A implements the protocol, explicitly complete onboarding and verify global pause/resume across two supported tabs; no paused activity is backfilled.
3. Switch active tabs, Chrome windows, and supported/unsupported sites. Verify the popup shows the correct scoped session and retains daily totals.
4. Complete an eligible attempt and regenerate. Verify exactly-once energy updates and ordered status/time/regeneration records in both popup and panel.
5. Disconnect/restart the worker. Confirm prior totals remain visible with an error; Refresh reconnects. Close surfaces and check for abandoned ports/listeners.
6. Verify keyboard controls, Escape/outside close, focus restoration, dark/light themes, reduced motion, 200% zoom, drag position, and composer clearance.

B3’s production integration and installed-Chrome task stays open until the APIs and this evidence are available. No mock test proves live ChatGPT detection or actual electricity measurement.
