import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './page/App';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('No #root element');

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The production page is prerendered; the dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
