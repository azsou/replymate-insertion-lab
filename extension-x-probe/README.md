# X paste probe v2 (manual, lab only)

One button. Tries the paste-first ladder on the X reply box with the sentence `ReplyMate lab test, not sent`, stops at the first rung that passes all checks, and reports per rung what happened.

v2 fixes the v1 mistake: X moves the composer into a dialog when the inline box is focused and the Send button there has a different test id. v2 re-finds the composer after every rung and reads the Send button inside the same scope (dialog first).

**What it never does:** click Reply, press Ctrl+Enter, like, follow, send any network request, or store anything. There is no `.click()` call and no `fetch`.

**Use it only on a test account you can afford to lose.** X's automation rules mention scripting the website; this is one scripted insertion on one click, but the risk is not zero.

## Steps
1. Download this branch as a ZIP and unzip it.
2. Chrome: `chrome://extensions`, Developer mode on. If v0.0.1 is installed, click Remove first, then Load unpacked and pick the `extension-x-probe` folder (version must show 0.0.2).
3. Log in to the test account yourself, open any public post page, reload the page once.
4. Click INTO the reply box yourself (a dialog may open). Leave it empty.
5. Press the small probe button once.
6. Copy the result box text back to the chat.
7. Clear the box (Ctrl+A, Backspace), close the dialog (choose Discard if asked), remove the extension, log out.

Good result: `ok: true`, `used: paste`, and the `buttons` entry for that rung shows `enabled: true`.
