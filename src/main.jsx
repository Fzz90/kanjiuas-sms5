import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/dm-sans/700-italic.css';
import '@fontsource/oxanium/400.css';
import '@fontsource/oxanium/500.css';
import '@fontsource/oxanium/600.css';
import '@fontsource/oxanium/700.css';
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
