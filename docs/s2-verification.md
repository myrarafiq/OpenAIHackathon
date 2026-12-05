# S2 integration and verification

S2 agreement confirmed by Sohaila on December 5, 2026, including Myra's review
and agreement. The runtime implementation follows [runtime-handoff.md](runtime-handoff.md).

## Implemented boundary

| Operation | Behavior |
| --- | --- |
| GET_SETTINGS / GET_SUMMARY | Existing typed read requests retained; summaries explicitly unavailable until production accounting exists |
| UPDATE_SETTINGS | Allowlisted partial patch; reject enabled without completed onboarding; persist before reply/broadcast |
| GET_PET_PREFERENCES / UPDATE_PET_PREFERENCES | Preserve the legacy sprout.petPreferences.v1 key; normalize stored values; serialize patches against the latest state, including partial position updates |
| CLEAR_LOCAL_DATA | Remove reserved production record/tip keys; preserve settings, appearance and isolated demo data |
| RESET_EXTENSION | Clear those production keys plus settings and pet appearance; observation defaults off |
| sprout.runtime.v1 port | Initial committed snapshot, then snapshots after writes; schema/version, revision, settings, preferences, summary |

The background is the only extension writer for production settings and pet
preferences. Its queue survives failed operations and rehydrates storage on every
operation. New worker instances require no in-memory state to recover settings.
The same queue orders initial snapshots and mutation broadcasts. Revisions are
scoped to a worker lifetime; reconnect treats its initial snapshot as fresh.

Existing read-only PlatformClient implementations remain valid. New mutation,
preference, subscription, deletion and reset methods are optional additions;
both provided clients implement all of them. RuntimeClient is the full interface.

The UI uses injected clients for settings and pet preferences. Mock clients use
per-client memory and always label summaries Demo, even inside an extension page.
They never call the real preference store. Legacy standalone preference helpers
delegate to the background in the extension and keep preview localStorage separate.

## Consent, connection and coverage

- Two-step setup explains value, privacy and estimate limits before enablement.
  Not now remains paused. Synthetic page clicks cannot enable observation or
  confirm deletion/reset. Controls await committed replies/snapshots.
- Snapshot updates deliver global pause/resume and preference changes to every
  connected content script and UI. A subscribed adapter waits for the initial
  snapshot rather than trusting a potentially stale GET_SETTINGS reply.
- On port loss or storage errors, the adapter disables itself immediately. The
  UI retains prior totals, marks observation unavailable, and offers retry.
  Reconnect is bounded to three attempts, then requires refresh/reload. Successful
  reconnect establishes a fresh adapter baseline; there is no polling or backfill.
- The live text profile remains unvalidated. Production event transport,
  accounting, ordered attempts, and active-tab session lookup are still A2/A3/A4
  work. An enabled preference never makes the summary claim active accounting.
  Production summaries return null energy and none coverage until that exists.
- The background derives sender context from Chrome, rejects other origins,
  other extension IDs, nested site frames and payload tab-ID injection. No page
  content, titles, URLs or account data are persisted or sent through these APIs.

## Data ownership

Settings use sprout.settings.v1 and retain 30-day retention. Pet preferences keep
sprout.petPreferences.v1 unchanged, avoiding a lossy copy migration. Stored values
are normalized on read and rewritten only through validated user patches.

A3/A4 must use sprout.records.v1 and sprout.tips.v1 (or update the deletion
allowlist together with any schema changes). Deletion APIs currently clear those
reserved keys; no production activity ledger has been implemented yet. Lifecycle
reconciliation during real-record deletion remains part of A3/A4, not evidence
that production accounting is complete. The rehearsal session-storage ledger is
separate and is not changed by normal activity deletion/reset.

## Verification evidence

Automated service/client/transport/UI tests cover concurrent partial writes,
legacy preference normalization, worker rehydration, failed writes/no success
broadcast, structured errors, initial snapshots, cross-client updates, disconnect
and reconnect, unsubscribe, spoofed senders, consent gating, history deletion
preservation, demo isolation, and prior-total retention on connection loss.
Final verification: 86 tests pass, TypeScript checks pass, and both release and
adapter-validation builds pass. Run npm run check and npm run build:validation.

Local browser preview verified the two setup steps, enablement, theme updates,
pause and deletion confirmation/cancel with no console errors observed. This uses
the mock client and does not establish installed-Chrome transport compatibility.

## Installed Chrome follow-up — pending

1. Build/reload dist, then reload two ChatGPT tabs.
2. Confirm observation starts off, old preferences survive, and both tabs show
   unavailable numeric accounting rather than suggesting measured zero.
3. Complete setup in one surface. Verify both tabs receive the preference and
   establish new baselines. Do not enable the validated-text profile.
4. Pause/resume from popup and companion. Verify both tabs stop/rebaseline.
5. Edit the pet name in one tab while changing coat/position in another. Both
   should converge without overwriting unrelated fields; reload preserves them.
6. Change theme/tips; verify both surfaces update after storage commits.
7. Stop the worker or reload the extension. Verify disconnect is visible,
   observation stops, reconnect/refresh recovers, and settings remain persisted.
8. Test cancel/confirm deletion and reset using disposable test data. Deletion
   preserves appearance/settings; reset turns observation off and clears them.
9. Confirm demo rehearsal totals remain separate and normal storage contains
   only allowlisted metadata/settings/preferences.
