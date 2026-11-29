import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

// Installable offline app: register the service worker in production
// builds only, so `npm run dev` never serves a stale cached shell.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Offline support is a bonus, not a requirement — the app works
      // fine without it.
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
