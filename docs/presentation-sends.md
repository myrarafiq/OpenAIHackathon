# Presentation send interaction

Build 2 starts at zero requests and zero Wh, with no preloaded sample activity. The in-page panel adds 0.3 Wh when a new user-message element appears after trusted composer interaction. It uses window capture for typing/Enter/Send/submit signals and a structural MutationObserver for the submitted user turn. Existing message elements are baselined. Repeated mutations and assistant streaming do not count again. Empty Enter does not count because no user turn appears. Navigating away cancels the pending interaction.

This counts submitted requests, not completed responses or actual electricity. It does not classify attachments, tools, or models. The 0.3 Wh coefficient is the bundled coarse proxy for a typical completed ordinary text exchange; applying it to sends is illustrative only. Production accounting and the production adapter are unchanged.

No prompt or answer contents are read, stored, logged, or transmitted. Totals remain in memory, reset on page refresh, and are separate from real activity. The popup has a separate zero snapshot; use the in-page panel for the interaction. The manual sample button remains under Session controls.

Reload Sprout at chrome://extensions and refresh ChatGPT. The panel footer must say Build 2, and its starting total must be 0 Wh. Send a text message: expect 0.3 Wh and one submitted request. A second send should show 0.6 Wh and two requests. Test both Send and Enter, pause, Shift+Enter, and navigation before presenting. The local showcase page includes a structural submission fixture for browser checks. ChatGPT DOM changes can still affect coverage.
