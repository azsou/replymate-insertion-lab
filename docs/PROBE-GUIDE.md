# Probe v3 guide (Windows 11, your own Chrome)

Two separate extensions, same code. One button, you click INTO a reply box first, press Run once. They never send, never click anything, no network, no storage.

- `extension-probe-social`: x.com, threads.com / threads.net, instagram.com, xiaohongshu.com, weibo.com, m.weibo.cn
- `extension-probe-chat` (optional): Slack web client and Discord web only. Use a TEST workspace / TEST server and a throwaway account. Discord's terms restrict modifying the client and auto-messaging; this probe only inserts text you then clear, but the risk is yours.

## Steps
1. Download the repo ZIP (Code, Download ZIP) and unzip.
2. chrome://extensions, Developer mode on, Load unpacked, pick `extension-probe-social` (v0.0.3). Remove any older probe first.
3. Log in to a TEST account yourself. Open a page that has a reply/comment box.
4. Click INTO the box (do not type). Keep it empty.
5. Press `Run probe` once (mode `auto`). Press `Copy result` and paste it back to the chat.
6. Clear the box yourself: Ctrl+A, Backspace. Close any dialog (Discard draft).
7. Remove the extension when done; log out.

## Reading the result
- `verdict: verified`: text readback matched, a disabled button became enabled, and it stayed stable. `used` is the rung that worked.
- `verdict: dom-only-unverified`: text is in the box but the page has no disabled button to flip (common for chat apps). Look at the page yourself: did Send/Post become active? Tell the chat what you saw.
- `verdict: failed`: no rung passed. Try the `mode` dropdown to test one rung at a time and send each result.
- `refused` / `no-editable`: box not empty / you did not click into a box first.

## Please also send
- Which site and which kind of box (home composer, reply, comment, DM).
- A screenshot (blur account names if you like).
- Whether anything unusual happened (captcha, warning, forced logout). If so, STOP testing that site.

## Order I suggest
Threads, Instagram, Weibo, Xiaohongshu (Xiaohongshu and Weibo terms are strict about plugins and automation: one run each, test account only). Slack and Discord last, only if you really want them.
