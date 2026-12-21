import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener(
    'load',
    () => {
      window.setTimeout(() => {
        registerSW({immediate: false});
      }, 2500);
    },
    {once: true}
  );
}

createRoot(document.getElementById('root')!).render(<App />);

