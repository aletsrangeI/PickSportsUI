import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import 'glisse/styles.css';
import './styles/tokens.css';
import './styles/global.css';
import { store } from './store';
import { ThemeProvider } from './hooks/useTheme';
import App from './App';

// Blindaje Anti-Pantalla Blanca: Detección y recuperación automática de chunks obsoletos
window.addEventListener('vite:preloadError', (event) => {
  console.warn('Vite preload error detected (stale chunks). Forcing page refresh for updated assets.', event);
  const lastReload = sessionStorage.getItem('last_chunk_reload');
  const now = Date.now();
  if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
    sessionStorage.setItem('last_chunk_reload', now.toString());
    window.location.reload();
  }
});

// Android: la refracción de glisse (filtro SVG sobre el fondo en vivo) baja el scroll de 120 a 24 fps
// en un Pixel 6 Pro. Sin ella el vidrio conserva desenfoque, tinte y borde, igual que en Safari.
if (/Android/i.test(navigator.userAgent)) {
  document.documentElement.dataset.glisseRefraction = 'off';
}

// Registro de Service Worker para PWA
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('ServiceWorker registration failed: ', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Provider>
  </React.StrictMode>
);
