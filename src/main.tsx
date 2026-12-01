import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { createAppRouter } from './router';
import { applySettings, loadSettings, prefersDark } from './settings/settings';
import './index.css';

applySettings(loadSettings(), prefersDark());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);
