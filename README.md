<p align="center"><img src="src/assets/sprout-mascot.svg" width="88" alt="Sprout, a little seed companion"></p>

<h1 align="center">Sprout 🌱</h1>
<p align="center"><strong>A little awareness for every big idea.</strong></p>
<p align="center">A tiny companion for more mindful AI use.<br>Built for <strong>OpenAI Hackday × VIP at NYU</strong>.</p>

## Meet Sprout

The usefulness of an AI answer is easy to see. The resources behind it are harder to notice.

Sprout is a Chrome extension for ChatGPT that brings an approximate electricity figure into your workflow, alongside a small, customizable pixel companion. Open its panel to understand your session, compare the estimate with a 10 W LED, and find an occasional practical idea for more deliberate AI use.

Sprout is curious, quiet, and encouraging. It supports useful work without guilt, quotas, or claims of a planet saved.

## The experience

- **Your little companion:** a draggable pixel mascot with appearance choices and expressive reactions.
- **Energy at a glance:** session and daily estimates in Wh, with clear coverage notes for activity that cannot be estimated.
- **A little context:** a simple LED comparison and an accessible methodology view.
- **One small idea:** deterministic, locally bundled guidance after a completed response, at most once per session. Suggestions wait during typing or streaming and can be dismissed or turned off.
- **Your control:** local-first design, readable status states, keyboard access, themes, and reduced-motion support.

## Try the prototype

Requires **Node.js 22.12+** and npm. Clone this repository, then run:

```sh
npm ci
npm run dev
```

Open a preview on the local URL printed by Vite:

| Preview | Path | What to try |
| --- | --- | --- |
| Toolbar popup | `/popup.html` | Today/session views, methodology, mock pause/resume |
| Guidance & state gallery | `/src/demo/guidance.html` | 17 fixtures, completion-triggered tips, typing/streaming suppression, errors, themes, reduced motion |
| Companion design | `/src/demo/index.html` | Character, panel layout, appearance and drag controls |
| Mascot gallery | `/src/demo/mascot.html` | Character moods and reactions |
| Background rehearsal | `/popup.html?rehearsal` | Synthetic start/complete/replay/reset; one completion remains 0.3 Wh |

**Preview data is simulated and labeled Demo.** The guidance preview keeps its own in-memory preference/history store and never writes into real extension activity.

### Load the Chrome extension

```sh
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select this repository’s `dist` folder.
3. Open ChatGPT at `https://chatgpt.com/` and open the Sprout toolbar popup.
4. After rebuilding, reload the extension and the ChatGPT tab.

### What works today

The repository contains the companion, popup, session presentation, methodology, guidance engine, fixture gallery, isolated background rehearsal, conservative ChatGPT adapter, and developer validation tooling.

**Production activity transport, accounting, onboarding, and parts of settings/runtime integration are still under development.** The normal runtime currently provides read-only summaries. Pause/resume and subscriptions have a capability-aware UI bridge and working mocks; live controls remain unavailable until the background implements and advertises them. The adapter keeps its text profile unvalidated. A demo is not evidence of live electricity measurement.

The guidance history service stores local preference, tip ID, opaque session ID, dismissal flag and timestamp; it has no prompt or answer content. Real guidance requires an observed new completion from the production summary/attempt feed, so a read-only default summary does not produce suggestions.

## About the numbers

Sprout estimates electricity; it cannot measure OpenAI’s actual server consumption.

The initial prototype uses a coarse **0.3 Wh per eligible completed text exchange** proxy for typical GPT-4o activity, based on [Epoch AI’s February 2025 analysis](https://epoch.ai/gradient-updates/how-much-energy-does-chatgpt-use), cited by [OpenAI Academy](https://academy.openai.com/en/public/clubs/higher-education-05x4z/resources/environmental-impact-of-ai).

```text
Estimated electricity = eligible completed exchanges × 0.3 Wh
LED equivalent minutes = Wh ÷ 10 W × 60
```

For example, three eligible completed exchanges produce a **0.9 Wh estimate**, equivalent to about **5.4 minutes of a 10 W LED**. Real usage varies with model, response length, reasoning and infrastructure. Interrupted and unsupported activity is excluded and disclosed; an unavailable estimate is distinct from zero. Electricity is not carbon emissions, and Sprout does not claim verified savings.

## Privacy and design

Normal use is designed to stay local: no backend, account, API key, extra LLM requests, analytics by default, or prompt/answer persistence. Source links open external sites only when selected. The extension requests `storage` and limits its content script to ChatGPT. In-page UI is isolated with Shadow DOM.

Sprout aligns with **SDG 12: Responsible Consumption and Production**, with supporting education goals under **SDG 13: Climate Action**.

## Built by

| Builder | Focus |
| --- | --- |
| **[Myra Rafiq](https://www.linkedin.com/in/myrarafiq/)** · Builder B | Product experience, companion, interface, guidance, accessibility and demo |
| **Sohaila** · Builder A | Extension integration, ChatGPT adapter, runtime, messaging, storage and accounting |

Built together for **OpenAI Hackday × VIP at NYU**.

## Development & handoff

```sh
npm run check             # Tests, TypeScript, release bundles and manifest checks
npm run build:validation  # Separate developer adapter validation build
```

Use `npm.cmd` in Windows PowerShell if its execution policy blocks `npm.ps1`. Build output and dependencies are not committed. Current inline sprite assets generate a known bundle-size warning.

- [Project context and ownership](AGENTS.md)
- [Ordered delivery checklist](docs/TODO.md)
- [Guidance behavior, persistence and fixture checks](docs/guidance.md)
- [Runtime integration contract and remaining work](docs/b3-runtime-integration.md)
- [Shared handoff and background rehearsal](docs/runtime-handoff.md)
- [Adapter validation](docs/adapter-validation.md)
- [Mascot design](docs/mascot.md)
