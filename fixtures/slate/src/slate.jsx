import React, { useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { createEditor, Node } from 'slate';
import { Slate, Editable, withReact } from 'slate-react';

let model = '';
const initial = [{ type: 'paragraph', children: [{ text: '' }] }];

function App() {
  const editor = useMemo(() => withReact(createEditor()), []);
  return (
    <Slate
      editor={editor}
      initialValue={initial}
      onChange={(v) => {
        model = v.map((n) => Node.string(n)).join('\n');
        document.getElementById('send').disabled = !model.trim();
      }}
    >
      <Editable placeholder="Post your reply" />
    </Slate>
  );
}
createRoot(document.getElementById('root')).render(<App />);
window.__model = () => model;
