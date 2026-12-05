# Sprout mascot

A tiny seedling companion with a mint body, rosy cheeks, espresso eyes, and an asymmetrical pair of leaves. Its personality is curious, gentle, and occasionally cheeky. A brief, optional pout can acknowledge a user-chosen awareness target; it never blocks work or rewards consumption.

## Preview

Run `npm run dev`, then open `http://127.0.0.1:5173/src/demo/mascot.html` (use the port Vite prints if different). This standalone mascot studio has nine states, animation replay, light/dark backgrounds, a still-mode toggle, and a composer-scale preview. A simulated energy control demonstrates a personal-target reaction. It has no observation, activity persistence, or live extension integration.

## Use

```tsx
import { SproutMascot } from './ui/SproutMascot';

<SproutMascot mood="idle" size={48} />
<SproutMascot mood="paused" size={48} label="Observation paused" />
```

`size` is the viewport width; height is approximately 1.38 times the width. The default is 64 pixels. Leave room above for the full leaf silhouette. At 36–48 pixels the silhouette and expression remain readable. The sheet is embedded locally by Vite; there are no remote image requests. Styles are included by the component so they also work when mounted in a Shadow DOM.

| State | Motion | Intended use |
| --- | --- | --- |
| `idle` | Slow 2px float and occasional blink | Neutral presence; not proof that observation is enabled |
| `wave` | Two brief body wiggles with raised arm | Initial greeting or direct interaction |
| `thinking` | Small, slow tilt | Generating, only when the platform reports that status |
| `delighted` | Two tiny hops, then settles | First welcome or an explicit playful interaction |
| `sad` | One gentle sigh and head dip | Brief acknowledgment of an optional personal awareness target |
| `cheeky` | Wink, tongue peek, playful wiggle | User-triggered play; never based on consuming more energy |
| `surprised` | One small hop | A playful explicit interaction |
| `paused` | Still, relaxed sleepy face | Observation paused |
| `unavailable` | Still, friendly neutral face | Unavailable estimates; explain the reason in text |

Remount with a new React `key` to replay a finite animation. Never trigger delight based on accumulated exchanges or Wh. Use adjacent text for unsupported, coverage, and adapter error details; do not make facial expressions the only status indicator. The mascot is decorative by default (`aria-hidden`). Supply `label` only if an accessible description is needed. It does not capture pointer events or act as a control. A surrounding button needs its own accessible name and focus style.

OS reduced-motion preference stops all animation. `still` also disables it explicitly. Unsupported and zero estimates should retain friendly neutral expressions with accurate adjacent text; sleepy is reserved for pause, not failure.

## Emotional reactions

The demo returns `sad`, `cheeky`, and `surprised` to idle after five seconds, even with still mode or reduced motion enabled. The reusable mascot is presentational: callers own the duration and triggers. `shouldShowTargetReaction` supplies the tested crossing rule. Only react when enabled, a response completed, coverage is complete, finite estimates cross a positive user-chosen target, and no target reaction has already appeared that session. Never react during streaming or to missing/partial coverage. Never claim a universal excessive-energy boundary. Do not add another proactive tip on top of this session's target reaction.

The demo begins at a clearly labeled simulated 2.7 Wh with an editable 3 Wh example target. Completing a demo response adds the profile's 0.3 Wh. The example target is not a recommended daily allowance. One reaction is allowed per demo session; Reset demo begins another. The checkbox disables target reactions immediately. Production preferences, daily resets, and live event wiring are not implemented by this design preview.

## Assets and source

- `src/assets/sprout-mascot.png`: transparent RGBA sheet, 2172 × 724, six equal 362px-wide columns: idle, blink, wave, curious, delighted, sleep.
- `src/assets/sprout-emotions.png`: matching six-column sheet: pout, head dip, cheeky wink, cheeky tilt, surprise, unused source pose. The removed contented face is not exposed in the component or previews.
- `src/ui/SproutMascot.tsx` and `.css`: reusable React component and scoped animation styles. Crops each column to its central 500px-high viewport; no bitmap modification at runtime.
- `src/demo/mascot.html`, `.tsx`, and `.css`: standalone design preview, served through Vite in development. It is not an extension build entry.

Created with the built-in image generation tool, followed by a cleanup edit for transparent, cleaner outlines. This is generated pixel-style art; the source remains available for future hand-pixel polish. It is an original seedling character inspired by the friendly presence of a desktop pet, rather than a reproduction of an existing pet.

The exact generation and cleanup prompts are in `docs/mascot-prompts.txt`.

## Myra companion integration

`src/ui/Pet.tsx` now wraps the pixel mascot in both the React companion and the existing draggable fixture preview (`src/demo/index.html`). Pet naming, appearance preferences, the daisy toggle, dragging, arrow-key positioning, and panel controls are preserved. The original stored `honey` appearance key now means Original mint; Berry, Lilac, and Forest use local CSS tints. No storage migration or additional permissions are needed.

The old moving-pupil art is replaced with the new expressive sprite: idle hovering gives a short cheeky wink, limited to once per 20 seconds per instance. Thinking and paused status override the wink. The fixture preview uses the same component for its header, panel, and widget. Light/dark themes and OS reduced motion continue to work, and hidden pages pause sprite motion. The removed Happy to be here pose is not an available mood.

Personal-target reactions remain an explicit simulation in the mascot studio. The live companion does not invent a target, infer excessive use, or trigger reactions from unavailable data. The shared-foundation background rehearsal and all activity accounting remain unchanged.
