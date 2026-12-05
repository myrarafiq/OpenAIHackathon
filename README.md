# Sprout

**A little awareness for every big idea.**

Sprout is a Chrome desktop extension for ChatGPT that makes estimated electricity use visible while you work. A small companion sits beside the composer, tracks eligible text exchanges, and offers an optional, practical sustainability suggestion when it may help.

Sprout is designed to be calm, useful, and easy to ignore when you need to focus. It supports awareness and deliberate work; it is not a usage limit or a measure of actual data-center consumption.

## Project status

This repository is at the start of implementation. The product requirements and contributor context are in [AGENTS.md](AGENTS.md). The initial release target is a working Chrome extension with a clearly labeled demo mode.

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

The first UI foundation is a standalone, fixture-driven preview. Open [`src/demo/index.html`](src/demo/index.html) in a browser to review the companion and panel hierarchy; choose another fixture state or switch themes from the preview controls. This is a visual fixture, not a live extension or ChatGPT integration.

The extension has not been scaffolded yet, so there are no install, development, test, or build commands at this stage. Once the stack and scripts are added, document the reproducible commands here. The intended defaults, if no suitable stack exists already, are TypeScript, React, Vite, and Chrome Manifest V3.

The PRD calls for a local demo mode that is always labeled **Demo**, uses separate or no persistence, and never mixes simulated activity with live totals. It also calls for real-browser checks of supported ChatGPT workflows and honest documentation of unsupported cases.

## Privacy

Sprout should run without a backend, account, API key, analytics by default, remote scripts, or additional LLM calls. Prompts, answers, conversation titles, and account details must not be stored or logged. Normal use is local; source links open only after the user chooses them.

## Repository

GitHub: [myrarafiq/OpenAIHackathon](https://github.com/myrarafiq/OpenAIHackathon)
