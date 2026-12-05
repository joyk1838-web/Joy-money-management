import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ensure stale service workers in dev don't serve outdated JavaScript
if ('serviceWorker' in navigator && (window.location.hostname === 'localhost' || window.location.port === '3000')) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const reg of registrations) {
      reg.unregister();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
