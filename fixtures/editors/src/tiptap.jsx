import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

const send = document.getElementById('send');
const editor = new Editor({
  element: document.getElementById('box'),
  extensions: [StarterKit],
  content: '',
  onUpdate: ({ editor }) => {
    send.disabled = !editor.getText().trim();
  },
});
window.__model = () => editor.getText();
