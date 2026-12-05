# Chrome demo and screenshots

The fastest reliable presentation path is the dedicated **Sprout Demo** extension.
It runs the real companion UI in Shadow DOM beside the actual ChatGPT page in
Chrome, using clearly labeled simulated records. It does not observe your chats,
run the adapter, send AI requests, or save activity/settings/preferences.

1. Run `npm ci` once if needed, then `npm run build:demo`.
2. Open `chrome://extensions`. Enable Developer mode and choose **Load unpacked**.
3. Select this checkout's `dist-demo` folder. The extension card says **Sprout Demo**.
4. Disable other unpacked Sprout builds temporarily; do not remove their data.
5. Open/reload `https://chatgpt.com/` in Chrome. The mascot and session panel open
   automatically, showing **Demo — simulated activity**, 0.9 Wh, a stated-power
   LED comparison, an ordered trail with a regeneration, and Today 2.1 Wh.
6. Use **+ Demo exchange** to update the sample total to 1.2 Wh, then **Reset demo**
   to restore the screenshot state. These controls never send a ChatGPT prompt.
7. Capture the actual Chrome window with the address bar and expanded Sprout panel
   visible. Keep the Demo disclosure in the screenshot. Drag the mascot if needed.
8. Close the panel for a compact companion screenshot; click the mascot to reopen.
   Use the toolbar popup for Today / Session / Settings / Method screenshots.

Suggested spoken description: “This is our Chrome extension running on ChatGPT.
The figures in this demo are simulated. Our prototype uses a coarse 0.3 Wh proxy
per eligible completed text exchange; it does not measure OpenAI's actual electricity.
The demo shows the intended interaction while live accounting is still being validated.”

Each demo tab and popup has its own in-memory sample state. Reload resets it; demo
numbers in one surface do not synchronize with another. Ordinary `npm run build`
continues to produce `dist` with normal consent-gated settings and unavailable live
accounting. The build check rejects showcase controls in ordinary release bundles.
The separate `build:validation` tool remains available for actual DOM verification.

Fallback preview: `npm run dev` and `/showcase.html` render the same demo UI on a
local preview page. This is useful for checking layout, but screenshots for the
live Chrome demonstration should use the installed extension on ChatGPT.
