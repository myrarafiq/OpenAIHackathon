# Sprout

**A little awareness for every big idea.**

Sprout is a Chrome desktop extension for ChatGPT that makes estimated electricity use visible while you work. A small companion sits beside the composer, tracks eligible text exchanges, and offers an optional, practical sustainability suggestion when it may help.

Sprout is designed to be calm, useful, and easy to ignore when you need to focus. It supports awareness and deliberate work; it is not a usage limit or a measure of actual data-center consumption.

## Project status

The extension foundation, expressive pixel mascot, draggable Shadow DOM companion, session-panel and toolbar-popup UI, isolated background rehearsal, and developer adapter-validation build are integrated. The adapter has automated baseline/lifecycle checks; live ChatGPT completion signals remain unvalidated. **Production event transport and energy accounting remain unfinished.** S2 adds explicit consent/settings controls, serialized preference writes and live runtime snapshots. Observation defaults off; enabling the preference does not make an energy estimate available. See [docs/TODO.md](docs/TODO.md) for completed implementation and pending validation.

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
3. Open the Sprout toolbar popup to see Today, Session, Settings, and Method. It uses the runtime snapshot client; observation defaults off and accounting is explicitly unavailable. Open the extension popup URL with `?rehearsal` for the separate labeled background demo.
4. Open or reload `https://chatgpt.com/`. The fixed Sprout companion should appear above the composer area. In DevTools Elements, locate `#sprout-extension-root` and its isolated shadow root.
5. After rebuilding, click **Reload** on the extension card, then reload ChatGPT. Inspect the extension card and service worker console for errors.

Only the `storage` permission is requested. The content script is restricted to `https://chatgpt.com/*`; there are no remote scripts, network requests, or prompt/answer reads. Chrome installation and real-browser behavior still require manual checks. See [adapter validation](docs/adapter-validation.md) for current evidence, integration boundaries, and the pending live checklist.

### Builder B handoff

- Import `PlatformClient` and the PRD data types from `src/contracts/`.
- Use `createMockClient` from `src/platform/mock-client.ts` in fixture-driven UI work. It accepts summary/settings overrides, returns isolated copies, always sets `demo: true`, and never touches storage.
- Use `createChromeClient` from `src/platform/chrome-client.ts` in the extension. Both clients preserve `getSummary()` and `getSettings()` and add settings/preferences mutations, snapshot subscriptions, clear and reset. See [S2 verification](docs/s2-verification.md).
- For example: `createMockClient({ summary: { observationStatus: 'unavailable' } })`.
- `popup.html` opens the product popup in `src/ui/Popup.tsx`. The isolated rehearsal remains available with `?rehearsal`; validation builds also expose the synthetic adapter fixture.
- `src/adapter/content.ts` creates `#sprout-extension-root` with an open shadow root and mounts the current companion UI there. Pet appearance preferences use a separate namespaced key in extension local storage and sync across ChatGPT tabs.
- S2 settings/preferences writes and snapshot subscriptions are implemented and agreed. Activity-event transport and production accounting remain pending. Subsequent contract changes should remain additive.

### Local preview

Run `npm run dev` and open the printed local URL followed by `/popup.html`. Outside the extension it explicitly shows **Demo — mock transport** and uses no extension storage. The standalone fixture preview is at [`src/demo/index.html`](src/demo/index.html); its pet customizations are saved locally in that preview origin. Neither preview is a live ChatGPT integration. The dev server is not loaded by the installed extension.

### Builder A milestone

The baseline/lifecycle adapter and isolated developer validation mode are implemented. Next validate the installed extension against ChatGPT and implement consent-gated activity/status transport and authoritative production accounting. S2 settings/preferences/subscriptions are implemented; their two-tab installed-Chrome verification remains pending. The isolated synthetic rehearsal already deduplicates completion at 0.3 Wh; it is not production accounting. Normal read-only summaries remain scaffold defaults.

The PRD calls for a local demo mode that is always labeled **Demo**, uses separate or no persistence, and never mixes simulated activity with live totals. It also calls for real-browser checks of supported ChatGPT workflows and honest documentation of unsupported cases.

## Privacy

Sprout should run without a backend, account, API key, analytics by default, remote scripts, or additional LLM calls. Prompts, answers, conversation titles, and account details must not be stored or logged. Normal use is local; source links open only after the user chooses them.

## Repository

GitHub: [myrarafiq/OpenAIHackathon](https://github.com/myrarafiq/OpenAIHackathon)

For the ordered, PR-sized work plan, see [docs/TODO.md](docs/TODO.md).

## Shared foundation rehearsal

See [docs/runtime-handoff.md](docs/runtime-handoff.md) for the proposed S2 handoff, implemented S3 demo flow, remaining production work, and Chrome rehearsal instructions. `npm run dev` → `/popup.html?rehearsal` uses an in-memory simulation; the installed extension page with the same query uses a separate background demo ledger. The normal popup is the product summary UI. Neither enables real observation.

## B3 panel and toolbar popup

The toolbar popup now opens the product summary UI: Today, Session, Settings, and Method. Run `npm run dev` and open `/popup.html` for a clearly labeled demo using the mock client. Installed Chrome uses initial and committed runtime snapshots. Refresh reconnects the subscription. Consent, observation preferences, tips/theme and confirmed data controls use the background API. Live activity accounting and active-tab session lookup remain pending; no active accounting or known-zero claim is made from an enabled preference.

The companion panel shares the energy display and grouped activity marks. The runtime exposes counts only, so marks are grouped by status and capped at 12 per group with full text counts; they do not imply chronology or measured differences.

The earlier background rehearsal remains available at `/popup.html?rehearsal`. To use its background transport in Chrome, open the extension popup URL with that query in an extension page. The product popup never mixes this rehearsal’s totals into real summaries.

## Screenshot-ready Chrome demo

Run npm run build:demo and load dist-demo through Chrome's Load unpacked control. Sprout Demo runs beside actual ChatGPT with explicitly simulated 0.9 Wh session / 2.1 Wh daily sample figures and manual demo controls. It captures no activity and writes no data. Follow [the Chrome demo instructions](docs/chrome-demo.md).
