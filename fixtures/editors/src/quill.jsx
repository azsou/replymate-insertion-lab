import Quill from 'quill';

const send = document.getElementById('send');
const quill = new Quill('#box', {});
quill.on('text-change', () => {
  send.disabled = !quill.getText().trim();
});
window.__model = () => quill.getText().replace(/\n$/, '');
