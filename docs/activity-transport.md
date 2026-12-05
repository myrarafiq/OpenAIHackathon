# A2: consent-gated activity transport

Normal release builds now deliver the existing adapter’s content-free lifecycle events to the background worker. The developer-validation and presentation branches remain isolated. The adapter’s initial baseline and unknown workload policy are unchanged; production energy totals remain unavailable until A3 accounting exists.

## Boundary and persistence

`ACTIVITY_EVENT` uses the existing schemaVersion/requestId/ok response envelope. Exactly seven metadata fields are accepted: event/attempt IDs, schema version, timestamp, kind, workload and regeneration boolean. Prompts, answers, titles, URLs, model-label strings, arbitrary fields and client-supplied tab IDs are rejected.

Only this extension’s top-frame content script on `https://chatgpt.com/` may submit events. The transport derives tab identity from the Chrome sender. Popup/extension pages, foreign senders and subframes cannot submit activity. The service also requires an explicit tab context and rechecks persisted enabled + onboarding flags before accepting new activity.

The authoritative runtime service serializes writes under `sprout.activityJournal.v1`. Entries contain only event metadata, sender tab ID, server receipt time and quarantine flag. Accepted writes prune entries older than 30 days, and the journal is bounded to 2,000 events. A3 still needs scheduled/startup retention cleanup when no new events arrive. A full/corrupt/unwritable journal fails closed rather than silently losing new records. Delete local activity and Reset Posie both remove the journal; clear preserves settings and appearance. Both operations retain only a content-free clear timestamp tombstone, so late retries with pre-clear timestamps cannot restore deleted activity.

Stable event IDs deduplicate retries, including rehydration after worker suspension. Reusing an ID with different metadata or tab identity is rejected. Missing-start, repeated-start and repeated-terminal signals are quarantined; they are never treated as confirmed eligible usage. New start/completion events while paused are ignored. An interrupted event can still close a previously recorded active attempt after a global pause.

## Delivery and failure

The content script delivers events sequentially with a maximum of 100 queued events. An unacknowledged event is retried once with the same ID. Individual sends time out after five seconds. Persistent failure stops adapter observation and shows a content-free alert telling the user to reload the page; subsequent settings updates cannot silently restart that failed delivery instance. Existing stored metadata remains intact.

## What this does not establish

This completes transport and bounded journaling, not production session/energy accounting. There is no model calibration, active-tab summary selection, derived day/session aggregation, stale-attempt recovery or numeric estimate added here. A3 must consume the journal with its quarantine flags and validated estimation profile. Current ChatGPT text classification remains unvalidated, so the adapter can emit unknown activity without inventing Wh.

Tests cover sender/consent restrictions, queued concurrent deliveries, stable-ID retries, lifecycle quarantine, pause handling, bounds/retention, storage errors and recovery, worker rehydration, deletion/reset and no URL persistence. Installed Chrome verification of this new production journal is still required; the team’s earlier successful demo check is separate evidence.
