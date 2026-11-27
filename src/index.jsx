import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { warmBackend } from './utils/api';

// Defer backend warm-up until the browser is idle so it never competes with
// initial critical bundle, font, or Firestore requests.
const scheduleWarmBackend = () => {
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => warmBackend(), { timeout: 3000 });
  } else {
    window.setTimeout(warmBackend, 2000);
  }
};

if (document.readyState === 'complete') {
  scheduleWarmBackend();
} else {
  window.addEventListener('load', scheduleWarmBackend, { once: true });
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);

// Register PWA Service Worker in production only (avoids interfering with Vite dev HMR)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('[ServiceWorker] Registration failed:', err);
    });
  });
}
