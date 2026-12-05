<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="src/assets/posie-readme.png">
    <img src="src/assets/posie-readme.gif" width="180" alt="Posie waving and blinking, your little energy companion">
  </picture>
</p>
<h1 align="center">Meet Posie 🌱</h1>
<p align="center"><strong>A little awareness for every big idea.</strong><br>A small companion for more mindful AI use.<br>Built for <strong>OpenAI Hackday × VIP at NYU</strong>.</p>

## Our pitch

AI helps us turn questions into ideas in seconds, but the resources behind an answer are easy to overlook. **Posie brings a little energy awareness into the place where that work happens.**

Posie is a Chrome extension for ChatGPT with a friendly, customizable pixel companion beside the composer. Its session panel makes approximate electricity use understandable, explains gaps in what can be estimated, and offers occasional practical ideas for more deliberate AI use. The aim is to help people complete useful work while noticing the resources behind it.

We designed Posie to make sustainability approachable: a quiet companion, clear estimates, and optional guidance without guilt or arbitrary usage limits.

## Why the UN Sustainable Development Goals matter

Our original product brief targets **SDG 12 — Responsible Consumption and Production**, supported by **SDG 13 — Climate Action**. Posie connects those goals to everyday digital habits:

| Target | How Posie aims to contribute |
| --- | --- |
| **Primary: SDG 12.8 — Information and awareness for sustainable lifestyles** | Make the resource implications of AI activity visible and explain what an electricity estimate means, where it comes from, and what it leaves out. |
| **Supporting: SDG 12.2 — Efficient use of natural resources** | Encourage deliberate choices, such as clarifying requirements and reflecting before an unnecessary repeat generation, while preserving task usefulness. |
| **Supporting: SDG 13.3 — Climate education and awareness** | Help users understand that electricity consumption and carbon emissions are related but distinct, and that carbon estimates need additional assumptions. |

These are product alignment goals. Posie does **not** measure the UN’s official indicators, demonstrate verified environmental savings, or claim that fewer prompts always mean less electricity.

Read the official UN targets: [SDG 12](https://sdgs.un.org/goals/goal12) · [SDG 13](https://sdgs.un.org/goals/goal13).

## The experience

- **A little character:** meet Posie, a draggable pixel mascot with appearance choices and expressive reactions.
- **An understandable session:** view estimated Wh, a stated-power 10 W LED comparison, daily/session summaries, and activity coverage.
- **A report to keep:** export the visible session/day summary as JSON, with coverage and explicit demo labels; no prompts, answers, or chat identifiers are included.
- **Trust and control:** inspect the methodology, choose observation and tip preferences, and manage local data.
- **Practical guidance:** the intended experience offers at most one optional suggestion per session, with no additional AI calls.
- **Companion comfort:** turn on Quiet mode to keep Posie still and hide her floating badge, or use Bring Posie back to restore her default position. Totals stay in the panel.
- **A calm interface:** keyboard interactions, light/dark themes, reduced motion, and an isolated in-page panel.

## Try Posie

Requires **Node.js 22.12+** and npm:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, followed by one of these paths:

| Preview | Path |
| --- | --- |
| Product popup | `/popup.html` |
| Presentation preview with illustrative figures | `/showcase.html` |
| Companion fixture preview | `/src/demo/index.html` |
| Mascot moods and reactions | `/src/demo/mascot.html` |
| Isolated start/complete/replay rehearsal | `/popup.html?rehearsal` |

Preview and presentation figures are simulated. They demonstrate the interface, not measured electricity consumption or validated live accounting.

### Install the Chrome prototype

```sh
npm run build
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select `dist`.
3. Open or reload `https://chatgpt.com/`, then open Posie’s toolbar popup.
4. After rebuilding, reload the extension and the ChatGPT tab.

For the dedicated presentation build, run `npm run build:demo` and load `dist-demo`. It starts at zero beside the actual ChatGPT page and updates illustrative totals when a newly submitted user turn is detected. It does not read message contents or persist activity, settings, or preferences. Send-based figures do not establish completed-response energy accounting. See [the Chrome demo guide](docs/chrome-demo.md).

## Current status

The companion, session panel, toolbar popup, consent/settings/preferences controls, runtime snapshots, conservative adapter, and isolated demo/validation tooling are implemented. **Production energy accounting is still unfinished, and live ChatGPT completion detection remains unvalidated.** Consent-gated metadata transport now journals adapter lifecycle events locally with sender validation and deduplication; it does not produce numeric estimates. See [the transport boundary](docs/activity-transport.md). Observation defaults off; enabling the preference does not make a numeric estimate available. Active-tab session lookup and some live integration checks remain pending.

The [delivery checklist](docs/TODO.md) separates implemented features, work in progress, and browser validation. The product direction and behavior remain the same following the rename from Sprout to Posie.

## About the numbers

Posie estimates electricity; it cannot measure OpenAI’s actual server consumption. The initial prototype uses a coarse **0.3 Wh per eligible completed text exchange** proxy for typical GPT-4o activity, based on [Epoch AI’s February 2025 analysis](https://epoch.ai/gradient-updates/how-much-energy-does-chatgpt-use), cited by [OpenAI Academy](https://academy.openai.com/en/public/clubs/higher-education-05x4z/resources/environmental-impact-of-ai).

```text
Estimated electricity = eligible completed exchanges × 0.3 Wh
LED equivalent minutes = Wh ÷ 10 W × 60
```

Three eligible completed exchanges produce a **0.9 Wh estimate**, equivalent to about **5.4 minutes of a 10 W LED**. Actual consumption varies with model, response length, reasoning, and infrastructure. Interrupted and unsupported activity is excluded and disclosed; unavailable energy is distinct from zero. Posie does not calculate verified energy savings or carbon emissions.

## Privacy

Normal use is designed to stay local: no backend, account, API key, extra LLM requests, remote scripts, analytics by default, or prompt/answer persistence. Source links open external sites only when selected. The extension requests `storage`, scopes its content script to ChatGPT, and isolates its interface with Shadow DOM.

## Built by

| Builder | Focus |
| --- | --- |
| **Sohaila** · Builder A | Extension integration, ChatGPT adapter, runtime, messaging, storage, and accounting |
| **[Myra Rafiq](https://www.linkedin.com/in/myrarafiq/)** · Builder B | Product experience, companion, interface, guidance, accessibility, and demo |

Built together for **OpenAI Hackday × VIP at NYU**.

## Development and handoff

```sh
npm run check             # Tests, TypeScript, release bundles and manifest checks
npm run build:validation  # Separate developer adapter validation build
npm run build:demo        # Isolated presentation extension
```

Use `npm.cmd` in Windows PowerShell if its execution policy blocks `npm.ps1`. Dependencies and build outputs are not committed. The inline mascot assets currently generate a known bundle-size warning.

- [Project context and ownership](AGENTS.md)
- [Delivery checklist](docs/TODO.md)
- [Runtime handoff](docs/runtime-handoff.md)
- [S2 implementation and verification](docs/s2-verification.md)
- [Adapter validation](docs/adapter-validation.md)
- [Chrome demonstration](docs/chrome-demo.md)
- [Mascot design](docs/mascot.md)

Internal storage keys, message identifiers, asset paths and component names may retain the legacy `sprout` prefix for compatibility. The public project name and default mascot name are **Posie**.
