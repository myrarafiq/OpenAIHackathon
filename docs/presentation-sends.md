# Presentation send interaction

The Chrome presentation build starts with three sample requests (0.9 Wh) and seven sample requests today (2.1 Wh). Clicking ChatGPT Send or pressing plain Enter in its composer adds one request and 0.3 Wh to the in-page illustrative totals. Key, click, and submit signals within 750 ms are deduplicated. Shift+Enter, composition, disabled send controls, synthetic events, and paused observation do not add requests.

This presentation shortcut counts submission intent, not confirmed response completion or actual electricity. It does not classify attachments, tools, or models. The 0.3 Wh coefficient is the bundled coarse proxy for a typical completed ordinary text exchange; applying it to sends is illustrative only. Production accounting and the production adapter are unchanged.

Only structural submission signals are read. No prompt or answer contents are accessed, stored, logged, or transmitted. Totals remain in memory, reset on page refresh, and are separate from real activity. The popup has its own sample snapshot; use the in-page panel for the live interaction.

To update an installed copy: reload Sprout at chrome://extensions, refresh ChatGPT, then send an ordinary text prompt. The session should move from 0.9 Wh / 3 requests to 1.2 Wh / 4 requests once. Test Send, Enter, Shift+Enter, and pause before presenting. ChatGPT DOM changes may prevent detection; sample controls remain available under Session controls.
