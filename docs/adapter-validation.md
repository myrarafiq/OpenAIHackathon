# ChatGPT adapter validation

## Implementation status

Builder A has implemented an event-driven adapter and lifecycle state machine.
The content script connects it behind `enabled && onboardingCompleted`. Current
background settings leave both false, so the release still observes no activity.
The adapter does not send activity to the background or calculate energy yet.
Its temporary mount-point attributes expose only status, a coverage reason, and
the last lifecycle event kind. They contain no conversation data or identifiers.

A separate developer validation build now provides explicit tab-only start/stop,
retry, structural inspection, and a bounded in-memory log. This build does not
change normal observation settings, send events to the background, persist
activity, or calculate energy. Normal release builds omit its controls and fixture.

## Run validation in Chrome

1. Run `npm run build:validation` (use `npm.cmd` in PowerShell if needed).
2. In `chrome://extensions`, temporarily disable other unpacked Sprout builds
   so only one content script owns the mount point. Keep their files/data intact.
3. Enable Developer mode, choose **Load unpacked**, and select `dist-validation`.
   Its extension name is **Sprout — Adapter validation**. Use this folder rather
   than `dist`; the normal build intentionally has no validation controls.
4. Reload ChatGPT. Expand **Developer adapter check — off** at the top right.
   It does not observe activity until you click **Start validation**. Collapse
   the panel when it obstructs reading; collapse does not stop an active test.
5. Click **Inspect structural signals** for an on-demand structural snapshot.
   A missing composer/main or unavailable structure is a detector problem. Do
   not alter storage or turn on the text-validation flag to work around it.
6. Click **Start validation**, then use a non-sensitive test chat normally.
   Opening existing history must not create attempt events. One observed send
   should produce one `attempt_started`, then one `attempt_completed`. Workload
   remains `unknown` for unvalidated ordinary-looking activity, and no Wh is shown.
7. Test stopping, navigation, regeneration, and the remaining checklist below.
   An explicit stop should produce `attempt_interrupted`, never a completion.
   Use **Retry with fresh baseline** after a detector failure.
8. Click **Stop validation** when finished. It interrupts any active attempt and
   removes activity listeners. Reload also resets the panel to off and clears
   its log. After testing, disable this build and re-enable your normal build.

The latest 100 rows contain only local attempt aliases, lifecycle kinds, bounded
state/coverage reasons, and workload categories. **Clear panel log** clears the
display and structural snapshot; it does not stop observation or reset an active
attempt. Neither log nor snapshot is exported, transmitted, or written to storage.
The start button accepts trusted user input, not synthetic page-dispatched clicks.
Structural inspection is a one-time user action and does not start observation.

## Check the controls without ChatGPT

The validation build's popup has **Open synthetic adapter fixture**. Alternatively,
run `npm run dev` and open `/adapter-check.html` on the printed localhost URL.
The page is always labeled **Demo — synthetic adapter check**. Start validation,
click **Send message**, then **Finish fixture response** or **Stop generating**.
**Replace fixture main** should make the detector unavailable until retry.
The fixture does not read composer text or call an AI service. Its invented
selectors exercise browser event handling, not compatibility with ChatGPT.

On December 5, 2026, the local browser fixture verified trusted start/send,
exactly one completion, explicit stop, main replacement/failure, one-click retry,
stopping during generation, log clearing, restart without backfill, and reload to
off, with no browser console errors observed. Live ChatGPT checks remain pending.

The browser inspection on December 5, 2026 was read-only and logged out. It
confirmed `main`, a composer `form`, `#mobile-composer-prompt`, and semantic button
labels. No prompt was submitted. The signed-in desktop selectors, generation,
completion, stop, regeneration, and tool markers remain **unverified live**.

`LIVE_TEXT_PROFILE_VALIDATED` in `src/adapter/chatgpt-dom.ts` is deliberately false.
The candidate reader classifies unvalidated ordinary-looking activity as unknown;
recognized unsupported activity stays unsupported. Do not switch the flag on
until the live checklist below has been completed for a narrowly stated surface.
Fixture-only tests pass a validated profile to exercise eligible-text behavior.
Fixture success does not establish compatibility with ChatGPT's current DOM.

## Integration boundary

`createChatGptAdapter(callbacks)` in `src/adapter/chatgpt.ts` returns a `PageAdapter`:

- `setEnabled(true)` establishes a fresh baseline and attaches listeners.
- `setEnabled(false)` interrupts an active attempt and detaches observers/listeners.
- `retry()` interrupts any active attempt and establishes a new baseline, never a backfill.
- `getState()` reports paused, ready, generating, or unavailable with a bounded reason.
- `dispose()` interrupts and releases timers, observers, and listeners.

Callbacks are `onEvent(ActivityEvent)`, `onState(AdapterState)`, and
`onCoverageGap(CoverageGap)`. Consumers must not throw from callbacks. Route keys
and turn keys stay in adapter memory; lifecycle events use independently generated
IDs and the existing shared contract. All selectors stay in `chatgpt-dom.ts`.
No changes to Myra's `PlatformClient` are needed in this increment.

The next increment must validate and transport events, persist lifecycle state,
reconcile sessions/days, and carry adapter status/coverage to background summaries.
The background must reject numeric eligibility for unknown/unsupported workloads.
The metadata-only coverage callback must be connected before enabling live use;
an unsupported or mid-generation baseline must never appear as measured zero.
Settings changes must call `setEnabled` immediately in every tab, and UI retry must
call `retry`. A plain default summary currently remains a scaffold response.

## Evidence required for an attempt

1. Observation is explicitly enabled, and a baseline exists.
2. A trusted composer Enter, send-button click, or form submit establishes intent.
   Shift/modified Enter, IME composition, repeat keys, disabled controls, and
   synthetic page-dispatched events do not establish intent.
3. A single new user turn confirms that intent within five seconds. No confirmed
   turn means no attempt. A regeneration must target the last assistant answer
   and show a structural reset/busy signal or a new assistant node.
4. A corresponding assistant turn is observed. Eligible text completion requires
   an observed generating signal, then a positive per-turn completion control,
   no remaining busy/stop signal, and no visible error.

Stop, pause, navigation, loss of essential structure, visible error, or the
15-minute safety deadline interrupt the attempt. The deadline never estimates
completion or electricity. A fast response whose generating phase was missed is
unknown, even if completed controls are present. A missing stop button alone or
an idle text interval never proves completion.

The five-second intent window and 15-minute abandonment window are conservative
engineering guards, not energy-model coefficients. Slow/queued submissions and
long responses can therefore be excluded. Missing coverage must be disclosed.

## Automated checks

Run `npm run check`. The adapter checks cover baseline/no backfill, intent expiry,
completion deduplication, stop, pause/resume, new-chat URL assignment, conversation
navigation, regeneration, failure/retry, unsupported/unknown workloads, message
content avoidance, hidden controls, and cleanup. jsdom supplies structural DOM
fixtures; it does not reproduce browser layout, native trusted events, or ChatGPT.

## Manual Chrome checklist — pending

Use a dedicated test chat and non-sensitive prompts chosen by the tester. Do not
save or paste prompt/answer text into logs or bug reports. Record only scenario,
pass/fail, lifecycle event counts, coverage reason, and tested Chrome version.
Use the separate validation build and its explicit start control described above.
Normal production onboarding, background event transport, and persisted totals
remain separate unfinished work. Changing storage directly is not an enablement path.

| Scenario | Expected result | Live result |
| --- | --- | --- |
| Install or decline onboarding | Paused; no activity listeners or events | Pending |
| Enable on existing chat | Baseline; old turns do not create events | Pending |
| Enable mid-generation | Coverage gap; existing generation never counts | Pending |
| Send text with Enter and with button | One start, then one terminal event | Pending |
| Repeated rendering/streaming mutations | No duplicate start/completion | Pending |
| First new chat acquires `/c/...` URL | Confirmed attempt preserved | Pending |
| Fast response with missed busy signal | Unknown workload; no numeric eligibility | Pending |
| Shift+Enter, IME, prevented/failed send | No confirmed new user turn, no attempt | Pending |
| Stop, including Escape if ChatGPT supports it | Interrupted; partial text never estimated | Pending |
| Explicit regeneration | Separate attempt only after structural generation evidence | Pending |
| Navigate to old chat, back/forward | Interrupt then baseline; no history replay | Pending |
| Reload, leave tab, restore from back/forward cache | No adoption of an existing generation | Pending |
| Pause during response, then resume | Interrupted; fresh baseline, no backfill | Pending |
| File, image, voice, search, research, tools | Unsupported or unknown; no text eligibility | Pending |
| Remove/rename essential selectors | Unavailable; no completions until explicit retry | Pending |
| Two tabs showing the same old conversation | No historical events in either tab | Pending |
| Retry after restoring essential structure | Fresh baseline; previous totals retained by background | Pending |

## Known limitations and conservative exclusions

- Candidate completion markers are copy controls scoped to the answer's article.
  If the current DOM places controls elsewhere, completion will remain unavailable.
- Only exact English labels and candidate test IDs are supported. Localized,
  alternative, custom GPT, reasoning, tool, research, voice, image, and attachment
  workflows are not validated ordinary text. Unrecognized modes remain unknown
  while the live validation flag is off; absence of known markers is not proof
  that the workload is text.
- Stop-button clicks are detected immediately. If a keyboard shortcut stops
  generation without a distinct stop/error marker, the DOM profile cannot yet
  distinguish that from completion. **Do not validate the text profile until
  that case is reliable or the supported workflow is narrowed explicitly.**
- Main-container replacement is treated as detector failure and requires retry.
  Replacing turns without stable IDs may also conservatively interrupt activity.
- Navigation is detected from same-origin links, browser history events, and
  pathname changes on DOM mutations. There is no private router integration or
  polling. A pathname change with no DOM mutation is detected at the next action.
- The initial new-chat URL promotion is preserved only with submission evidence
  and retained turn identities; ambiguous transitions rebaseline instead.
- User/assistant structural IDs and a pathname are held transiently for matching.
  No titles, full URLs, prompts, answers, page HTML, or account details are logged,
  emitted, transmitted, or persisted. Optional visible model labels are omitted.
- The adapter watches structural mutations in `main`, with a shell observer for
  root/navigation changes. It ignores character-data changes and ordinary text
  node insertion, batches relevant mutations, and uses only bounded deadlines.
  Real-browser responsiveness and performance have not yet been measured.
