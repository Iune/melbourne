import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';

import { App } from './App';
import { TooltipProvider } from './components/ui/tooltip';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Unable to find root element');
}

// Hash routing keeps every step and page linkable on static hosts such as GitHub Pages, which cannot serve
// client-side path routes on a refresh.
createRoot(rootElement).render(
  <StrictMode>
    <HashRouter>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </HashRouter>
  </StrictMode>,
);
