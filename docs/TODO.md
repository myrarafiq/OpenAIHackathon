# Posie delivery checklist

Integrated implementation status as of December 5, 2026. Checked items are implemented in this checkout; PR and commit links record prior merges. Live validation, human agreement, and unfinished runtime behavior remain open even when related UI or fixtures exist. P1 starts after P0 is stable.

## Shared foundation

- [x] **S1 — Scaffold extension foundation** ([PR #1](https://github.com/myrarafiq/OpenAIHackathon/pull/1)): Manifest V3, Vite/React, typed read-only transport, mock client, and Shadow DOM mount.
- [x] **S2 implementation — Document the UI/runtime handoff** ([PR #3](https://github.com/myrarafiq/OpenAIHackathon/pull/3)): ownership, consent gates, additive messaging, subscriptions, preferences, and mount boundary in [runtime-handoff.md](runtime-handoff.md).
- [x] **S2 agreement/integration**: Myra’s review/agreement confirmed by Sohaila on December 5, 2026. Implemented serialized background settings/preferences, additive typed mutation APIs, initial/committed snapshot subscriptions with reconnect, global adapter pause/rebaseline, and injected UI clients. Legacy pet preferences preserved; controls await committed settings. See [S2 verification](s2-verification.md).
- [x] **S3 implementation — Connect the isolated synthetic vertical slice** (PR #3): start/complete/replay/reset → background demo ledger → summary → companion; completion replay stays at 0.3 Wh. Separate session-storage ledger and sender-boundary tests.
- [ ] **S3 installed-Chrome rehearsal**: run [the checklist](runtime-handoff.md) through the actual worker. A local reducer preview does not verify extension messaging.

## Builder A — Sohaila (extension integration and data)

- [x] **A1 implementation — Baseline and lifecycle adapter** (commit dc3a5c4): submission plus new-user-turn evidence, completion candidates, regeneration, stop, navigation, pause/resume, failure/retry, and metadata-only events. No history backfill.
- [x] **A1 tooling — Isolated developer validation mode** (commit 91e6889): explicit tab-only start/stop, bounded memory log, structural snapshot, retry, and synthetic DOM fixture. Normal builds exclude diagnostic controls; unvalidated text stays unknown.
- [ ] **A1 live validation**: verify the candidate selectors and completion/stop/navigation signals in installed Chrome, including existing chats, new-chat URL assignment, reload, regeneration, multiple tabs, and unsupported workflows. Keep the text profile unvalidated until evidence supports it. See [adapter-validation.md](adapter-validation.md).
- [x] **A2 implementation — Consent-gated activity transport** (`feature/consented-activity-transport`): top-frame sender-derived identity, strict metadata validation, current consent checks, ordered bounded delivery/retry, serialized 30-day bounded background journal, dedupe/quarantine and visible failure. Delete/reset includes journal. See [activity-transport.md](activity-transport.md).
- [ ] **A2 installed-Chrome validation**: inspect the new production journal after enable/send/completion, pause, retry and clear/reset. Demo/validation builds remain separate; prior demo verification does not validate this journal.
- [x] **A3 accounting engine** (`feature/production-accounting-engine`): pure exactly-once reducer, stored versioned estimates, per-tab sessions, local-day totals, retention, explicit lost-tab interruption, ordered attempts and nullable coverage. See [production-accounting.md](production-accounting.md). Engine tests do not establish live integration.
- [ ] **A3 production wiring and persistence**: connect the engine to the merged A2 transport; validate stored ledgers, serialize journal/ledger commits, manage tab-lifetime identities, schedule retention, recover lost tabs, and publish committed scoped summaries. Demo accounting is not a replacement.
- [x] **A4 settings foundation (S2)**: consent-gated global observation preferences, tips/theme, confirmed delete/reset APIs, live snapshot subscriptions, and serialized validated pet patches against the existing key.
- [ ] **A4 production follow-up**: active-tab session lookup and reconciliation of real active attempts/history during deletion/reset after A2/A3 production accounting; installed multi-tab validation.
- [x] **A5 completed tests — Transport, adapter, and demo checks**: read-only message validation, baseline/lifecycle behavior, developer controls/privacy, rehearsal deduplication and sender boundary, plus release/validation build checks.
- [ ] **A5 remaining tests — Production accounting/storage/settings**: out-of-order events, stale attempts, concurrent tabs, local date/timezone boundaries, retention, pause/delete/reset, and unsupported-only totals.
- [x] **A6 build integration — Browser-safe content bundle**: React production environment is compiled explicitly; builds reject remaining process.env references and check validation-mode isolation.
- [ ] **A6 installed-extension validation**: Chrome permissions, live supported workflows, persistence contents, failure UI, no unexpected outbound requests, and measured responsiveness. Local fixture checks do not complete this task.

## Builder B — Myra (product experience and guidance)

- [x] **B1 — Companion visual foundation and final mascot integration** ([PR #2](https://github.com/myrarafiq/OpenAIHackathon/pull/2), PR #3): current expressive pixel sprite assets, mascot moods/reactions, design tokens, reduced-motion styling, draggable companion, and fixture previews. Current sprite art replaces the earlier cursor-following vector eyes.
- [x] **B2 implemented controls — Pet appearance and position**: name/coat/accessory controls, viewport-normalized drag position, local persistence, and cross-tab preference notifications.
- [x] **B2 preference integration (S2)**: product UI uses its injected runtime client; background owns serialized preference patches; legacy key preserved; demo preferences isolated in memory.
- [x] **B2 companion comfort** (`feature/companion-comfort`): persisted quiet mode (still mascot and hidden floating badge), plus default-position recovery from popup/panel settings. Background persistence/legacy validation and local browser interactions verified; totals, name and appearance are preserved.
- [ ] **B2 installed-browser validation**: verify concurrent preference edits, keyboard positioning, persistence/navigation and composer clearance in Chrome.
- [x] **B3 — Session panel and toolbar popup UI** ([PR #4](https://github.com/myrarafiq/OpenAIHackathon/pull/4)): shared energy cards, stated-power 10 W LED comparison, bounded marks grouped by status with complete text counts, visible coverage, today/session/settings/method views, refresh/retry, and Open ChatGPT. Pause is explicitly disabled pending APIs.
- [x] **B3 S2 runtime wiring**: connect committed observation controls, settings/preferences/summaries subscriptions, disconnect state, and retry to popup and companion.
- [ ] **B3 production/browser follow-up**: active-tab lookup, ordered attempts and regeneration flags await production accounting; verify popup/panel interactions and multi-tab transport in installed Chrome.
- [x] **B4 implemented views — Read-only settings and methodology**: current settings presentation, proxy/source/limitations, LED formula, local privacy, and electricity/carbon distinction.
- [x] **B4 settings/onboarding implementation (S2)**: two-step explicit enable/not-now, theme/tips preferences, inline delete/reset confirmation, pause/resume preferences and committed background updates. Live accounting remains explicitly unavailable.
- [ ] **B4 installed-browser follow-up**: validate consent/persistence, cross-tab controls, deletion/reset with production records, and accessibility in installed Chrome.
- [x] **B5 implemented fixtures — Visual state previews**: standalone state/theme fixture preview and isolated background rehearsal, separate from live totals.
- [ ] **B5 guidance/full coverage**: deterministic one-tip-per-session rules, dismissal/history/global disablement, never during typing/streaming, and complete required fixture coverage including errors and reduced motion.
- [x] **B6 implemented mount — Shadow DOM companion integration**: one guarded mount preserves UI and the consent-gated adapter; separate validation build mounts diagnostics instead. Panel supports Escape/outside dismissal and focus return.
- [ ] **B6 installed-browser follow-up**: verify focus, safe placement/fallback, zoom/narrow widths, visible adapter failure, reduced motion, and compatibility with ChatGPT controls.
- [x] **B7 implemented demo foundation**: clearly labeled separate demo/fixture data and reset/replay rehearsal controls.
- [ ] **B7 remaining — Accessibility/demo/study materials**: full accessibility checks, three-minute script, reliable installed demo rehearsal, screenshots, docs/evaluation.md, and honest study observations if collected.

## P0 stabilization (both builders)

- [ ] **S2 installed-Chrome verification**: run the two-tab settings/preferences/reconnect checklist in [s2-verification.md](s2-verification.md). Local previews and mocked Chrome tests pass; installed-browser evidence remains pending.

- [x] **Integration — Combine PRs #2/#3/#4 and Builder A validation**: preserve current mascot, product popup, isolated rehearsal and diagnostic mode; resolve bootstrap conflict and refresh setup/handoff documentation. Combined verification: 63 tests, TypeScript, release/validation builds, and local popup/mascot/replay smoke checks pass.
- [ ] **P0-1 — End-to-end review**: exercise PRD acceptance scenarios, fix material defects, and document supported/unsupported workflows and remaining limitations.
- [ ] **P0-2 — Release handoff**: final installation/reproducibility checks, installable release, screenshots, and live/demo rehearsal. Review inline sprite packaging: the current release content bundle is about 2.2 MB and emits a chunk-size warning.

## P1 (after P0 is stable)

- [x] **Summary JSON export** (`feature/session-report-export`): download session/day totals and coverage from popup/panel, with explicit demo/send-intent labels and no conversation content or identifiers. Local browser download and JSON contents verified; installed-Chrome export remains pending.
- [ ] Seven-day history, optional outcome reflection, reusable phrasing, and rotating education cards.

## Updating this list

Keep completed implementation separate from pending integration and real-browser verification. Link PRs or commits; do not mark the entire product or production accounting complete because fixture or demo checks pass.

## Demo deadline integration

- [x] Merge PR #5 UI preparation with S2: retain capability-aware scoped adapters, optional chronological attempt records and regeneration flags; keep authoritative snapshot subscriptions and background-owned preferences.
- [x] Add a separate Posie Demo Chrome build with visible simulation labels, sample energy/attempt trail, manual exchange/reset controls, and automatic panel opening. See [Chrome demo](chrome-demo.md).
- [ ] Capture the installed Posie Demo on the actual ChatGPT page in Chrome. Do not mark local preview screenshots as an installed-extension check.

- [x] **Deadline demo safety** (`feature/demo-send-safety`): exclude companion events and unrelated keyboard input from send counts; serialize reset with accepted sends and recover after update failures. Automated regression checks added.

## Team-reported Chrome verification

Myra confirmed on December 5, 2026 that the team verified the current demo on Sohaila’s computer in Chrome at the actual ChatGPT site. This records the reported working demo; it does not mark production accounting, all multi-tab/persistence scenarios, or the new report export as installed-browser verified.
