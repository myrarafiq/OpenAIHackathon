# Sprout delivery checklist

Work through the P0 items in order. Aim for one focused pull request per numbered item; mark implemented items complete with their feature branch noted; record merge PRs when available. Keep validation and integration tasks open until verified. Keep Builder A and Builder B work independent except for the named integration checkpoints. P1 starts after P0 is stable.

## Shared foundation

- [x] **S1 — Scaffold extension foundation** (merged to `main`, PR #1): Manifest V3, Vite/React, typed transport boundary, mock client, and empty Shadow DOM mount point.
- [ ] **S2 — Agree on UI/runtime handoff**: Proposed handoff documented in [runtime-handoff.md](runtime-handoff.md), including consent, settings mutations, subscriptions, pet preferences, mounting and ownership. Both-builder review and production mutations/subscriptions remain pending.
- [ ] **S3 — Connect and rehearse the first vertical slice**: Synthetic event → isolated background demo ledger → summary → visible companion is implemented on `feature/shared-foundation`, with duplicate-completion checks. Installed-Chrome rehearsal remains pending; see [runtime-handoff.md](runtime-handoff.md).

## Builder A — Sohaila (extension integration and data)

- [ ] **A1 — Validate the ChatGPT adapter**: establish an initial baseline; detect a new user turn and assistant completion; handle regeneration, stop, navigation, reload, multiple tabs, and adapter failure; never backfill existing turns.
- [ ] **A2 — Add consent-gated event transport**: submit validated, content-free lifecycle events only after explicit enablement; preserve privacy and idempotency.
- [ ] **A3 — Implement authoritative accounting and local persistence**: profiles, 0.3 Wh default proxy, exactly-once completion, per-tab sessions, local-day totals, 30-day retention, recovery after worker restart, and serialized writes.
- [ ] **A4 — Implement settings and data controls**: enable/pause/resume, tips/theme, delete/reset data, and the UI settings messages; include local pet appearance preferences so customization follows the user across supported tabs and navigation.
- [ ] **A5 — Add lifecycle, accounting, storage, and validation tests**: duplicates, out-of-order events, stale attempts, concurrent tabs, timezone/day boundaries, pause/delete, and unsupported coverage.
- [ ] **A6 — Validate the unpacked extension in Chrome**: live supported workflows, permissions, storage contents, failure state, and no unexpected network requests; document what is and is not supported.

## Builder B — Myra (product experience and guidance)

- [x] **B1 — Build the kawaii Sprout companion and visual foundation** (implemented on `feature/kawaii-companion`): cohesive kawaii design tokens; expressive pixel-style pet with cursor-following eyes, blinking, and gentle motion; standalone character, fixed companion, expanded panel, and interactive UI fixtures. Keep the character calm and nonjudgmental.
- [ ] **B2 — Finalize pet customization and persistence integration**: name/color/accessory controls and draggable position now persist in local extension storage and sync across ChatGPT tabs. Coordinate this preference path with Builder A, then polish keyboard positioning and verify persistence through page navigation. Keep the pet in the viewport and clear of the composer.
- [x] **B3 — Build the session panel and toolbar popup UI** (`feature/session-panel-popup`): shared energy cards, 10 W LED comparison, bounded activity marks grouped by status, coverage for all excluded categories, today/session views, settings/method navigation, and explicit pending pause control.
- [ ] **B3 integration follow-up**: connect pause/resume, live summary subscriptions and active-tab session lookup when Builder A provides the runtime APIs; supply ordered attempts and regeneration flags for a chronological trail. Validate popup and panel in installed Chrome.
- [ ] **B4 — Build onboarding, settings, and methodology**: two-step enablement, local-privacy expectations, theme and tips controls, deletion confirmation, benchmark source/limitations, and electricity/carbon distinction.
- [ ] **B5 — Add deterministic guidance and full fixture coverage**: one optional tip per session; never show during typing/streaming; ready, generating, completed, regenerating, interrupted, unsupported, paused, unavailable, error, theme, and reduced-motion fixtures.
- [ ] **B6 — Integrate the companion into the Shadow DOM mount**: focus behavior, no duplicate mount, safe position/fallback, visible failure state, and coordination with Builder A’s adapter bootstrap.
- [ ] **B7 — Finish accessible demo and study materials**: separate clearly labeled demo data, reliable reset, three-minute demo flow, `docs/evaluation.md`, and honest user-study observations if collected.

## P0 stabilization (both builders)

- [ ] **P0-1 — End-to-end review**: exercise the acceptance checklist in the PRD, fix material defects, document supported/unsupported workflows and known limitations.
- [ ] **P0-2 — Release handoff**: reproducible install/build steps, unpacked extension, screenshots, and demo rehearsal.

## P1 (after P0 is stable)

- [ ] Seven-day local history, optional session reflection, JSON export, manually reusable phrasing suggestions, and rotating education cards.

## Updating this list

Keep task order and ownership current. Add a short PR link or merged commit beside completed items. If implementation reveals a dependency, update the relevant task before starting the next item.
