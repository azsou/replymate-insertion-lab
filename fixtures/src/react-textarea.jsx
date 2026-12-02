import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  const [v, setV] = useState('');
  return (
    <div>
      <textarea id="box" aria-label="Post your reply" value={v} onChange={(e) => setV(e.target.value)} />
      <button id="send" disabled={!v.trim()} onClick={() => { window.__sent = (window.__sent || 0) + 1; }}>Reply</button>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
