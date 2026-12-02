# X paste probe (manual, lab only)

One button. Tries the paste-first ladder on the X reply box with the sentence `ReplyMate lab test, not sent`, then shows which rung worked and whether the Reply button became enabled.

**What it never does:** click Reply, press Ctrl+Enter, like, follow, send any network request, or store anything. The code has no `.click()` call and no `fetch`.

**Use it only on a test account you can afford to lose.** X's automation rules mention scripting the website; this is one scripted insertion on one click, but the risk is not zero.

## Steps
1. Download this repo as a ZIP (Code, Download ZIP) and unzip it.
2. Chrome: `chrome://extensions`, turn on Developer mode, Load unpacked, pick the `extension-x-probe` folder.
3. Log in to the test account yourself, open any public post page.
4. Press the small button at the bottom left, once.
5. Read the result box. Then clear the reply box yourself: Ctrl+A, Backspace.
6. Remove the extension when done.

Paste the result box text back to the chat. `used: paste` plus `replyButtonEnabledNow: true` means the paste rung works on real X.
