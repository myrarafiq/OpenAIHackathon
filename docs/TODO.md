# Sprout delivery checklist

Integrated implementation status as of December 5, 2026. Checked items are implemented and included in the combined main integration. Live validation, human agreement, and unfinished runtime behavior remain open even when related UI or fixtures exist. P1 starts after P0 is stable.

## Shared foundation

- [x] **S1 — Scaffold extension foundation** ([PR #1](https://github.com/myrarafiq/OpenAIHackathon/pull/1)): Manifest V3, Vite/React, typed read-only transport, mock client, and Shadow DOM mount.
- [x] **S2 implementation — Document the UI/runtime handoff** ([PR #3](https://github.com/myrarafiq/OpenAIHackathon/pull/3)): ownership, consent gates, additive messaging, subscriptions, preferences, and mount boundary in [runtime-handoff.md](runtime-handoff.md).
- [ ] **S2 agreement/integration**: both builders review the handoff; implement production settings mutations/subscriptions and migrate pet writes behind the background API.
- [x] **S3 implementation — Connect the isolated synthetic vertical slice** (PR #3): start/complete/replay/reset → background demo ledger → summary → companion; completion replay stays at 0.3 Wh. Separate session-storage ledger and sender-boundary tests.
- [ ] **S3 installed-Chrome rehearsal**: run [the checklist](runtime-handoff.md) through the actual worker. A local reducer preview does not verify extension messaging.

## Builder A — Sohaila (extension integration and data)

- [x] **A1 implementation — Baseline and lifecycle adapter** (commit dc3a5c4): submission plus new-user-turn evidence, completion candidates, regeneration, stop, navigation, pause/resume, failure/retry, and metadata-only events. No history backfill.
- [x] **A1 tooling — Isolated developer validation mode** (commit 91e6889): explicit tab-only start/stop, bounded memory log, structural snapshot, retry, and synthetic DOM fixture. Normal builds exclude diagnostic controls; unvalidated text stays unknown.
- [ ] **A1 live validation**: verify the candidate selectors and completion/stop/navigation signals in installed Chrome, including existing chats, new-chat URL assignment, reload, regeneration, multiple tabs, and unsupported workflows. Keep the text profile unvalidated until evidence supports it. See [adapter-validation.md](adapter-validation.md).
- [ ] **A2 — Add production consent-gated event transport**: submit validated, content-free events only after onboarding enablement; preserve privacy, sender validation, and idempotency. Developer validation and REHEARSAL transport are separate.
- [ ] **A3 — Implement authoritative production accounting and persistence**: profiles, exactly-once completion, per-tab sessions, local-day totals, 30-day retention, worker recovery, serialized writes, and coverage. Demo accounting is not a replacement.
- [ ] **A4 — Implement settings and data controls**: global enable/pause/resume, tips/theme, delete/reset, live subscriptions, active-tab session lookup, and validated serialized preference patches/migration.
- [x] **A5 completed tests — Transport, adapter, and demo checks**: read-only message validation, baseline/lifecycle behavior, developer controls/privacy, rehearsal deduplication and sender boundary, plus release/validation build checks.
- [ ] **A5 remaining tests — Production accounting/storage/settings**: out-of-order events, stale attempts, concurrent tabs, local date/timezone boundaries, retention, pause/delete/reset, and unsupported-only totals.
- [x] **A6 build integration — Browser-safe content bundle**: React production environment is compiled explicitly; builds reject remaining process.env references and check validation-mode isolation.
- [ ] **A6 installed-extension validation**: Chrome permissions, live supported workflows, persistence contents, failure UI, no unexpected outbound requests, and measured responsiveness. Local fixture checks do not complete this task.

## Builder B — Myra (product experience and guidance)

- [x] **B1 — Companion visual foundation and final mascot integration** ([PR #2](https://github.com/myrarafiq/OpenAIHackathon/pull/2), PR #3): current expressive pixel sprite assets, mascot moods/reactions, design tokens, reduced-motion styling, draggable companion, and fixture previews. Current sprite art replaces the earlier cursor-following vector eyes.
- [x] **B2 implemented controls — Pet appearance and position**: name/coat/accessory controls, viewport-normalized drag position, local persistence, and cross-tab preference notifications.
- [ ] **B2 production integration/validation**: migrate preference writes to Builder A's background API, polish keyboard positioning, verify persistence/navigation and composer clearance in Chrome.
- [x] **B3 — Session panel and toolbar popup UI** ([PR #4](https://github.com/myrarafiq/OpenAIHackathon/pull/4)): shared energy cards, stated-power 10 W LED comparison, bounded marks grouped by status with complete text counts, visible coverage, today/session/settings/method views, refresh/retry, and Open ChatGPT. Pause is explicitly disabled pending APIs.
- [x] **B3 UI runtime connection** (`feature/live-session-integration`): optional capability negotiation, scoped snapshots, acknowledgement-based pause/resume UI, subscription/disconnect cleanup, isolated mock state changes, and timestamped attempts with regeneration flags. See [b3-runtime-integration.md](b3-runtime-integration.md).
- [ ] **B3 production/runtime/browser follow-up**: Builder A implements/advertises the proposed APIs and supplies scoped snapshots/attempts; verify pause/resume, subscriptions, active-tab lookup and popup/panel behavior in installed Chrome. Main is still read only; Chrome automation timed out before inspection.
- [x] **B4 implemented views — Read-only settings and methodology**: current settings presentation, proxy/source/limitations, LED formula, local privacy, and electricity/carbon distinction.
- [ ] **B4 remaining — Onboarding and working controls**: two-step enablement, theme/tips changes, deletion confirmation, real pause/resume, and persisted background updates.
- [x] **B5 implemented fixtures — Visual state previews**: standalone state/theme fixture preview and isolated background rehearsal, separate from live totals.
- [x] **B5 guidance and fixture implementation** (`feature/guidance-fixtures`): deterministic completion-triggered rules, once-per-session serialized claims, dismissal/history/global disablement, typing/streaming gates, manual education, and 17 state/error/theme/reduced-motion fixtures. Automated and local browser checks documented in [guidance.md](guidance.md).
- [ ] **B5 production follow-up**: verify against the completed live summary/attempt feed and installed Chrome; integrate guidance history with authoritative clear-data/reset and settings controls when Builder A implements them.
- [x] **B6 implemented mount — Shadow DOM companion integration**: one guarded mount preserves UI and the consent-gated adapter; separate validation build mounts diagnostics instead. Panel supports Escape/outside dismissal and focus return.
- [ ] **B6 installed-browser follow-up**: verify focus, safe placement/fallback, zoom/narrow widths, visible adapter failure, reduced motion, and compatibility with ChatGPT controls.
- [x] **B7 implemented demo foundation**: clearly labeled separate demo/fixture data and reset/replay rehearsal controls.
- [ ] **B7 remaining — Accessibility/demo/study materials**: full accessibility checks, three-minute script, reliable installed demo rehearsal, screenshots, docs/evaluation.md, and honest study observations if collected.

## P0 stabilization (both builders)

- [x] **Integration — Combine PRs #2/#3/#4 and Builder A validation**: preserve current mascot, product popup, isolated rehearsal and diagnostic mode; resolve bootstrap conflict and refresh setup/handoff documentation. Combined verification: 63 tests, TypeScript, release/validation builds, and local popup/mascot/replay smoke checks pass.
- [ ] **P0-1 — End-to-end review**: exercise PRD acceptance scenarios, fix material defects, and document supported/unsupported workflows and remaining limitations.
- [ ] **P0-2 — Release handoff**: final installation/reproducibility checks, installable release, screenshots, and live/demo rehearsal. Review inline sprite packaging: the current release content bundle is about 2.2 MB and emits a chunk-size warning.

## P1 (after P0 is stable)

- [ ] Seven-day history, optional outcome reflection, JSON export, reusable phrasing, and rotating education cards.

## Updating this list

Keep completed implementation separate from pending integration and real-browser verification. Link PRs or commits; do not mark the entire product or production accounting complete because fixture or demo checks pass.
