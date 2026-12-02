import { createEditor, $getRoot, $createParagraphNode } from 'lexical';
import { registerRichText } from '@lexical/rich-text';
import { registerHistory, createEmptyHistoryState } from '@lexical/history';

const el = document.getElementById('box');
const send = document.getElementById('send');
const editor = createEditor({ namespace: 'lab', onError: (e) => { console.error(e); } });
editor.setRootElement(el);
registerRichText(editor);
registerHistory(editor, createEmptyHistoryState(), 300);
let text = '';
editor.registerUpdateListener(({ editorState }) => {
  text = editorState.read(() => $getRoot().getTextContent(), { editor });
  send.disabled = !text.trim();
});
editor.update(() => {
  const r = $getRoot();
  if (r.isEmpty()) r.append($createParagraphNode());
});
window.__model = () => text;
