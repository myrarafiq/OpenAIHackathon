# Sprout project context

Use this file as the quick project brief when working in this repository. The full product requirements document (PRD) supplied by the team is the source of truth if a detail is missing here.

## Product

Sprout is a Chrome desktop extension for ChatGPT that makes the estimated electricity associated with supported text-chat activity visible in a small, calm companion beside the composer. It offers a session view, a daily summary, and at most one relevant, optional sustainability suggestion per session. Product promise: **“A little awareness for every big idea.”** The goal is energy awareness and deliberate, useful work, not a usage limit or a message counter.

## Team and ownership

- **Builder A: Sohaila.** Owns extension integration and data: manifest/build setup, content-script bootstrap and ChatGPT adapter, background worker, messaging, storage, sessions, estimation profiles, and event correctness.
- **Builder B: Myra (the user).** Owns product experience and guidance: design tokens, mascot/assets, widget, expanded panel, popup, onboarding, settings, methodology presentation, guidance content/rules, accessibility, demo presentation, and `docs/evaluation.md`.
- Shared contracts live in `src/contracts/`: Builder A maintains them; both builders review. Builder A supplies setup instructions for `README.md`; Builder B supplies demo instructions. Builder A supplies methodology facts; Builder B edits their presentation in `docs/methodology.md`.
- Avoid concurrent edits to the same shared file. Builder B should use a mock platform client so UI work can proceed independently. Builder A owns dependency and lockfile changes. Integrate early and keep shared contract changes additive after initial agreement.

## Product and implementation principles

- Finish P0 before P1. Build a working extension and a clearly labeled demo mode, not only a static mockup.
- Lead with electricity (Wh); activity counts are supporting detail. Keep estimates transparent, understandable, and easy to inspect through onboarding and methodology.
- Be friendly and nonjudgmental. Never imply that necessary AI work is irresponsible, shame users, gamify higher consumption, or claim energy savings without evidence.
- Preserve task usefulness. Fewer requests are not automatically better.
- Keep normal use local: no backend, account, API key, additional LLM calls, analytics by default, or transmission/storage/logging of prompts and answers.
- Do not claim to measure actual OpenAI/server electricity. Missing or unsupported coverage must not look like zero.
- Keep the ChatGPT integration replaceable behind a page adapter. Do not rely on private endpoints, auth tokens, internal React state, guessed token counts, or request interception.
- Keep permissions minimal and scoped to `https://chatgpt.com/*` plus local storage. Isolate in-page UI with Shadow DOM.
- Respect keyboard access, visible focus, reduced motion, light/dark themes, and unobtrusive behavior.

## Estimation and accounting facts

- MVP profile: versioned coarse proxy of **0.3 Wh per eligible completed ordinary text exchange**, based on an approximately typical GPT-4o query estimate cited by OpenAI Academy from Epoch AI research. Show the actual model, source, publication year, system boundary, and limitations in methodology. It is not calibrated to every model, request, reasoning setting, or infrastructure condition.
- Formula: `estimated Wh = eligible completed exchanges × profile Wh per exchange`. Keep full precision internally; format for display with units and up to one decimal place (trim trailing zeros). Never invent workload multipliers, fractional interrupted estimates, confidence bounds, or “energy saved” figures.
- Count only exchanges initiated while observation is enabled, after the adapter baseline, classified as ordinary text, observed complete, not previously recorded, and not known unsupported. Explicit completed regenerations are separate attempts.
- Interrupted and unsupported activity is metadata, excluded from the numeric estimate, and surfaced as a visible coverage note. If only unsupported activity exists, energy is unavailable (`null`/dash), not zero. Zero is valid only when there is no eligible activity and no known coverage gap.
- Sessions are per observed browser tab; start a new one after 30 minutes without observed interaction or when the tab session ends. Daily totals aggregate unique events across tabs and use local completion date keys. Default retention is 30 days. Pause is global and does not backfill; delete local data clears activity/history and tip history while preserving basic settings unless a full reset is chosen.

## P0 experience and behavior

- Compact companion near the ChatGPT composer, with a safe fixed-position fallback; never obscure composing, sending, stopping, scrolling, or reading.
- Expanded session panel with Wh, one simple stated-power comparison (10 W LED; minutes = Wh ÷ watts × 60), completed exchanges, attempt trail, coverage note when needed, optional inline tip, today total, pause, and methodology access.
- Toolbar popup with today/session summaries, status and coverage, settings, methodology, and an explicit button to open ChatGPT when outside the supported site.
- First-use two-step onboarding explaining value, estimation limits, local privacy, and enable/not-now controls. Never claim observation before the user enables it.
- Settings: observation on/off, tips on/off, system/light/dark theme, delete local data, methodology, and clearly separate demo mode.
- Deterministic bundled guidance only; no LLM. At most one proactive tip per session, only after a response completes, never while typing/streaming, and never in a blocking modal. Tips are dismissible and globally disableable.
- Show explicit generating, paused, unavailable, unsupported, and zero states. If adapter detection fails, stop new numeric estimates, retain prior totals, disclose failure, and offer retry.
- Demo uses separate/no persistence, always says “Demo,” never mixes simulated records with real totals, and must not imply live integration works.

## Architecture and contract guardrails

Preferred defaults if the repository has no established stack: TypeScript, React, Vite/Manifest V3, CSS variables, Chrome local storage, Vitest for pure logic, local SVG assets. Preserve an existing suitable stack if present.

Runtime flow: ChatGPT DOM → content-script adapter → normalized events → background worker (validation, dedupe, session/accounting, persistence, estimates) → popup and in-page UI. Background worker is authoritative for writes and must rehydrate from storage after suspension; serialize writes to avoid cross-tab lost updates.

Shared event/model contract defaults:

- `Workload = "text" | "unsupported" | "unknown"`.
- Events carry schema version, event/attempt IDs, timestamp, kind (`attempt_started`, `attempt_completed`, `attempt_interrupted`), workload, regeneration flag, and optional visible model label.
- Summaries expose nullable estimated Wh, eligible completed count, interrupted/unsupported/unknown counts, and coverage (`complete`/`partial`/`none`). A nullable estimate means no numeric estimate is available; `0` means a genuine zero under known coverage.
- Never store prompt/answer text, titles, account details, or full conversation URLs. Treat DOM-derived strings as untrusted; validate extension messages; do not render page strings as HTML.
- Events are idempotent, attempts have one terminal state, duplicate observations/completions do not inflate totals, opening old chats does not backfill, stale active attempts recover as interrupted, and session/day/event totals must reconcile.

## Repository workflow

The user supplied repository is [myrarafiq/OpenAIHackathon](https://github.com/myrarafiq/OpenAIHackathon). At the time this brief was written, the checked-out workspace had no project files or configured Git remote; inspect the current tree before assuming that remains true. Follow the existing repository structure and instructions as they appear. Builder B owns UI-facing work under `src/ui/`, `src/guidance/`, `src/assets/`, and `src/demo/`; shared contract changes require coordination/review.

## P0 completion target

An installable extension can be enabled; a supported completed exchange updates its session estimate exactly once; the panel explains the estimate and comparison; local daily totals persist; interrupted/unsupported activity remains visible as incomplete coverage; a useful optional suggestion can appear; users can find methodology, pause, and delete records; themes, keyboard use, and reduced motion work; live mode is distinct from demo; and core event/estimation behavior is checked. Document supported/unsupported workflows and known limitations honestly.

The original PRD contains the complete design direction, detailed screen specifications, test matrix, evaluation plan, and delivery schedule. Consult it when implementing specific details.
