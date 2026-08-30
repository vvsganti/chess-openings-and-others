import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useAppStore } from './store/useAppStore';
import './index.css';

// Kick off hydration (presets + custom openings + progress) once, before the
// first paint's data is needed. init() is idempotent, so StrictMode's dev-only
// double-invocation of effects elsewhere in the tree can never duplicate it.
void useAppStore.getState().init();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('#root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
