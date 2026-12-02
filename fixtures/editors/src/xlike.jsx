import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Editor, EditorState } from 'draft-js';

// Draft.js editor wearing the attributes observed on real X (see docs/real-world-evidence.md).
// This is NOT X's code: no typeahead, no custom paste handling. It only reuses the real selectors and the
// disabled/aria-disabled signal, so the ladder and locator can be exercised against X-shaped markup.
let model = '';
function App() {
  const [s, setS] = useState(() => EditorState.createEmpty());
  useEffect(() => {
    const ed = document.querySelector('.public-DraftEditor-content');
    if (ed) {
      ed.setAttribute('data-testid', 'tweetTextarea_0');
      ed.setAttribute('aria-label', 'Post text');
    }
  }, []);
  return (
    <Editor
      editorState={s}
      placeholder="Post your reply"
      onChange={(n) => {
        model = n.getCurrentContent().getPlainText();
        const b = document.querySelector('[data-testid="tweetButtonInline"]');
        const empty = !model.trim();
        b.disabled = empty;
        b.setAttribute('aria-disabled', empty ? 'true' : 'false');
        setS(n);
      }}
    />
  );
}
ReactDOM.render(<App />, document.getElementById('root'));
window.__model = () => model;
