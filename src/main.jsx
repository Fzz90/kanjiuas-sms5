import '@fontsource/sour-gummy/400.css';
import '@fontsource/sour-gummy/400-italic.css';
import '@fontsource/sour-gummy/500.css';
import '@fontsource/sour-gummy/600.css';
import '@fontsource/sour-gummy/600-italic.css';
import '@fontsource/sour-gummy/700.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './theme.css';

// Polyfill queueMicrotask for legacy Chrome (< 71) and Safari (< 12.1) before React mounts.
if (typeof window !== 'undefined' && typeof window.queueMicrotask !== 'function') {
  window.queueMicrotask = function queueMicrotaskPolyfill(callback) {
    Promise.resolve().then(callback).catch(function rethrow(error) {
      setTimeout(function throwAsync() { throw error; }, 0);
    });
  };
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
