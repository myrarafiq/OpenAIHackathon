# Production accounting engine

`src/accounting/ledger.ts` implements the deterministic accounting layer for A3.
It is **not connected to the live worker yet**. The normal extension still shows
unavailable production estimates. The separate Chrome demo is unchanged.

## Implemented behavior

- A start observed with consent must precede a completion. Duplicate event IDs
  return the existing ledger; conflicting payloads fail closed. A second terminal,
  missing start, reversed timestamp, or changed regeneration flag is quarantined
  (ignored by accounting). Unknown starts cannot become eligible through a later
  terminal claiming text. Explicit regenerations with their own attempt IDs count
  separately.
- Completed ordinary-text attempts store 0.3 Wh and the fixed profile ID/version.
  Reads sum stored estimates rather than applying today's profile to history.
  This is the PRD's coarse proxy, not measured electricity. The engine does not
  validate or change the adapter's text classification.
- Interrupted, unsupported and unknown attempts are excluded from energy. Gap-only
  totals are `null`; mixed eligible/gap totals retain energy with partial coverage.
  Empty accounting totals are zero; a UI must separately disclose unavailable
  observation or a tab that has never been observed.
- Worker-supplied tab-lifetime IDs isolate sessions. A new start after at least
  30 minutes without an event starts another session. A long response updates
  session activity when its terminal event arrives. Session attempts are ordered;
  daily totals aggregate all tabs using local terminal-date keys frozen on write.
- `interruptTab` settles active attempts after confirmed tab loss without
  fabricating fractional estimates. Ordinary service-worker suspension must not
  call this function. Settled attempts remain unchanged.
- `pruneLedger` removes records older than 30 days, including abandoned active
  metadata. New starts prune before enforcing a 2,000-attempt bound. Call pruning
  during scheduled/startup maintenance as well; reads alone do not delete data.
- The reducer copies accepted metadata only, rejects extra event fields, and
  stores no model strings, prompts, answers, page URLs or titles. Retrying a
  transaction does not mutate the input ledger. State is JSON-serializable.

## Runtime integration still required

Activity transport PR #12 is merged. The worker still needs to validate stored state
before passing it here, serialize load/reduce/save transactions, and persist the
returned ledger alongside the accepted journal event before acknowledging or
broadcasting it. Storage errors must retain the prior committed snapshot. No
separate writable total should be maintained.

The worker must supply a validated event, current consent, its own clock, and an
opaque tab-lifetime identity that survives worker suspension but rotates when the
tab/browser lifetime ends. Raw page data must never supply that identity. Keep the
transport's clear/reset timestamp barrier; deleting the ledger must not allow a
late delivery to restore deleted activity.

Use `accountingView` for the selected tab's current session and global local-day
total. Active-tab lookup, adapter health, pause status, subscriptions, validated
storage rehydration, startup/tab-close recovery, maintenance scheduling and
clear/reset integration remain worker responsibilities. Do not label the adapter
text profile validated or show active observation merely because this engine exists.

## Verification

The reducer tests cover exactly-once accounting, persistence round trips,
immutable snapshots, conflicting and out-of-order events, consent/pause,
unsupported/unknown and partial coverage, regeneration, multi-tab reconciliation,
the session inactivity boundary, frozen daily date keys, terminal recovery,
retention, metadata validation and capacity. These are local automated checks;
they do not replace an installed-Chrome production rehearsal.
