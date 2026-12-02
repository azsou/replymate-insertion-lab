# Real-world evidence log

Only things actually observed. Everything else is marked NOT TESTED. No account identifiers are recorded here.

## X (x.com), observed 2026-12-02

How: a human logged in to a secondary test account in a cloud browser; the page was a public status page (logged-in view). Read-only DOM inspection, then one typing test. Nothing was sent, liked or followed. The account was logged out afterwards.

### Reply composer (empty state)

- Editor: Draft.js (markers `data-contents`, `data-block`, `data-editor`, `public-DraftStyleDefault-block`).
- Editable element: `div.public-DraftEditor-content[contenteditable=true][role=textbox][aria-label="Post text"][data-testid="tweetTextarea_0"]`.
- Placeholder: `Post your reply` (`public-DraftEditorPlaceholder-inner`).
- Reply button: `button[data-testid="tweetButtonInline"]` with `disabled` and `aria-disabled="true"` while empty.
- Class names are hashed (`css-...`, `r-...`): never use classes as locators.

### Typing test (browser-level real input, NOT the extension's paste/execCommand)

- Filled the composer with a short test sentence: the Reply button lost `aria-disabled="true"` (became enabled).
- Cleared with Ctrl+A, Backspace: the button returned to `aria-disabled="true"` and the placeholder came back.
- Never clicked Reply, never pressed Ctrl+Enter.
- Note: right after typing, previously cached element refs went stale (Draft re-rendered the node). Re-query before acting.

### NOT TESTED on real X

- The extension's `paste` rung and `execCommand` rung (the lab's browser tool cannot run scripts or load the extension).
- Mentions/typeahead behaviour, emoji, multi-line, long text, reply-in-modal, quote/post composers.
- Other accounts, languages, A/B variants, mobile web.

### What this means for the ladder

- The lab's Draft.js fixture: only `paste` verified; `execCommand` corrupted the editor DOM (removeChild error) before paste could run. X uses Draft.js, so `paste` must be the first rung for contenteditable.
- `button[data-testid="tweetButtonInline"]` is a usable app-state signal: disabled and aria-disabled flip together with the editor content.
- Locators should lean on `data-testid` and `aria-label`, never on classes.

## Other platforms

Threads, Weibo (logged-out) showed login walls; Instagram and Xiaohongshu were not opened. All NOT TESTED.
