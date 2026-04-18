import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/ui-primitives.css';
import './styles/module-button-overrides.css';
import './styles/dashboard-shell.css';
import './styles/global.css';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  const shouldIgnoreDevtoolsMessage = (args = []) => {
    const text = args
      .filter((item) => typeof item === 'string')
      .join(' ')
      .toLowerCase();
    return text.includes('download the react devtools for a better development experience');
  };

  const originalInfo = console.info;
  const originalLog = console.log;
  const originalDebug = console.debug;

  console.info = (...args) => {
    if (shouldIgnoreDevtoolsMessage(args)) {
      return;
    }
    originalInfo(...args);
  };

  console.log = (...args) => {
    if (shouldIgnoreDevtoolsMessage(args)) {
      return;
    }
    originalLog(...args);
  };

  console.debug = (...args) => {
    if (shouldIgnoreDevtoolsMessage(args)) {
      return;
    }
    originalDebug(...args);
  };
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
