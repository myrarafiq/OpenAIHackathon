# Sprout

**A little awareness for every big idea.**

Sprout is a Chrome desktop extension for ChatGPT that makes estimated electricity use visible while you work. A small companion sits beside the composer, tracks eligible text exchanges, and offers an optional, practical sustainability suggestion when it may help.

Sprout is designed to be calm, useful, and easy to ignore when you need to focus. It supports awareness and deliberate work; it is not a usage limit or a measure of actual data-center consumption.

## Project status

The Builder A foundation is scaffolded with TypeScript, React, Vite, and Chrome Manifest V3. The unpacked build includes a background worker, a read-only messaging client, a temporary popup for checking connectivity, and an empty Shadow DOM mount point on ChatGPT. A conservative ChatGPT adapter and lifecycle tests are implemented; its live completion signals are not yet validated. **Accounting, consent controls, and the product UI are not implemented yet.** Observation is off, and no activity is recorded. The product requirements and contributor context are in [AGENTS.md](AGENTS.md).

## What Sprout aims to provide

- A compact in-page companion and an expanded session panel.
- Session and daily electricity estimates for supported, completed text exchanges.
- Clear coverage notes for interrupted, unsupported, or unobservable activity.
- An extension popup, first-use onboarding, settings, and an accessible methodology view.
- Optional, locally bundled sustainability guidance, with no extra AI calls.
- Local persistence, pause/resume controls, and deletion of local activity data.
- Light and dark themes, keyboard access, and reduced-motion support.

## Estimates and limitations

The MVP uses a versioned proxy of approximately **0.3 Wh per eligible completed text exchange**, based on a typical GPT-4o query estimate cited by OpenAI Academy from Epoch AI research. Sprout cannot measure actual OpenAI electricity use, hidden reasoning, infrastructure allocation, or the exact workload behind a response. Real consumption varies by model, request, and infrastructure.

The estimate is calculated as:

```text
estimated Wh = eligible completed exchanges × profile Wh per exchange
```

Interrupted and unsupported activity is excluded from the numeric estimate and shown as a coverage limitation. An unavailable estimate is not presented as zero. See [AGENTS.md](AGENTS.md) for implementation guardrails; the extension’s methodology view should provide the full source, calculation, and limitations.

## Team

- **Builder A — Sohaila:** extension integration and data, including the manifest/build, ChatGPT adapter, background worker, messaging, storage, sessions, estimation, and event correctness.
- **Builder B — Myra:** product experience and guidance, including UI, mascot/assets, onboarding, settings, methodology presentation, accessibility, and demo experience.

Shared contracts are maintained by Builder A and reviewed by both builders. Coordinate before changing shared contracts or dependencies.

## Development

Requires Node.js 22.12 or newer and npm. In Windows PowerShell, use `npm.cmd` if the execution policy blocks `npm.ps1`.

```sh
npm ci
npm run check
```

`npm run check` runs transport, adapter lifecycle, and DOM-fixture tests, TypeScript checks, both release bundles, and a manifest/entry-point check. `npm run test`, `npm run typecheck`, and `npm run build` can also run separately. Build output is in `dist/`; it is not committed.

### Developer adapter validation

Run `npm run build:validation` to produce a separate `dist-validation/` extension named **Sprout — Adapter validation**. Temporarily disable other Sprout builds, load this folder through Chrome's **Load unpacked** control, and reload ChatGPT. Expand **Developer adapter check — off** and click **Start validation** only when ready to test. The panel provides stop, retry, structural snapshots, and the latest 100 metadata log entries. It keeps no activity history, changes no normal settings, and produces no energy estimates. Reload resets it to off.

Follow the [validation instructions and live checklist](docs/adapter-validation.md). The validation popup also links to a **Demo — synthetic adapter check** page for testing controls without sending prompts. Normal builds exclude the validation panel and fixture. Both builds check that content scripts do not require Node globals, including the React `process.env` issue discovered during UI integration review.

### Load the foundation in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select this repository's `dist` folder.
3. Open the Sprout toolbar popup. It should say **Extension foundation check**, **Transport connected**, and **Observation off**.
4. Open or reload `https://chatgpt.com/`. In that page's DevTools Elements panel, locate `#sprout-extension-root` and its empty shadow root. There is no visible companion yet.
5. After rebuilding, click **Reload** on the extension card, then reload ChatGPT. Inspect the extension card and service worker console for errors.

Only the `storage` permission is requested. The content script is restricted to `https://chatgpt.com/*`; there are no remote scripts, network requests, or prompt/answer reads. Chrome installation and real-browser behavior still require manual checks. See [adapter validation](docs/adapter-validation.md) for current evidence, integration boundaries, and the pending live checklist.

### Builder B handoff

- Import `PlatformClient` and the PRD data types from `src/contracts/`.
- Use `createMockClient` from `src/platform/mock-client.ts` in fixture-driven UI work. It accepts summary/settings overrides, returns isolated copies, always sets `demo: true`, and never touches storage.
- Use `createChromeClient` from `src/platform/chrome-client.ts` in the extension. Both clients currently expose `getSummary()` and `getSettings()`.
- For example: `createMockClient({ summary: { observationStatus: 'unavailable' } })`.
- `popup.html` currently points to a temporary check in `src/platform/foundation.tsx`. Replace that entry with the product popup under `src/ui/` when ready. Keep product UI in Builder B's owned folders.
- `src/adapter/content.ts` reserves `#sprout-extension-root` with an open shadow root. UI mount wiring will be coordinated during integration.
- Activity/settings mutations, update subscriptions, consent, and real accounting are deliberately pending. Review the initial contracts together before building those integrations; subsequent contract changes should be additive.

### Local preview

Run `npm run dev` and open the printed local URL followed by `/popup.html`. Outside the extension it explicitly shows **Demo — mock transport** and uses no persistence. This is a foundation connectivity preview; interactive simulation and product demo controls belong to Builder B's later demo work. The dev server is not loaded by the installed extension.

### Next Builder A milestone

The replaceable adapter now establishes a baseline, requires submission evidence plus a new user turn, and handles candidate completion/stop/navigation signals. Fixture tests verify lifecycle behavior. Its live text profile remains unvalidated, so ordinary-looking activity is classified as unknown. Next, connect consent-gated activity/status transport and authoritative background accounting, then run the [live validation checklist](docs/adapter-validation.md). A synthetic start/completion should yield exactly 0.3 Wh once before enabling real estimates. Current read-only responses are scaffold defaults, not persisted usage records or evidence of live detection.

The PRD calls for a local demo mode that is always labeled **Demo**, uses separate or no persistence, and never mixes simulated activity with live totals. It also calls for real-browser checks of supported ChatGPT workflows and honest documentation of unsupported cases.

## Privacy

Sprout should run without a backend, account, API key, analytics by default, remote scripts, or additional LLM calls. Prompts, answers, conversation titles, and account details must not be stored or logged. Normal use is local; source links open only after the user chooses them.

## Repository

GitHub: [myrarafiq/OpenAIHackathon](https://github.com/myrarafiq/OpenAIHackathon)
