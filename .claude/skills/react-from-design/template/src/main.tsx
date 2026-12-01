import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
// CSS order matters: design-system base first, component CSS (via routes), then surfaces, app and theme overrides last.
import './styles/global.css';
import './styles/layout.css';
import { router } from './routes';
import './styles/surfaces.css';
import './styles/app.css';
import './styles/theme.css';
import './i18n/i18n';
import { store } from './reduxstore/store';
import { applyTheme } from './theme/applyTheme';

// All colours, fonts and shapes come from src/design.config.json.
applyTheme();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </Provider>
  </React.StrictMode>,
);
