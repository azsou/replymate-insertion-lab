import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Editor, EditorState } from 'draft-js';

let model = '';
function App() {
  const [s, setS] = useState(() => EditorState.createEmpty());
  return (
    <Editor
      editorState={s}
      onChange={(n) => {
        model = n.getCurrentContent().getPlainText();
        document.getElementById('send').disabled = !model.trim();
        setS(n);
      }}
    />
  );
}
ReactDOM.render(<App />, document.getElementById('root'));
window.__model = () => model;
