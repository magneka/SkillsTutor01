import { createApp } from 'vue';
import { createPinia } from 'pinia';
// CSS order matters: design-system base first, component CSS (via App.vue and the router's page imports), then surfaces, app and theme overrides last.
import './styles/global.css';
import './styles/layout.css';
import App from './App.vue';
import { makeRouter } from './router';
import './styles/surfaces.css';
import './styles/app.css';
import './styles/theme.css';
import './i18n/i18n';
import { applyTheme } from './theme/applyTheme';

// All colours, fonts and shapes come from src/design.config.json.
applyTheme();

createApp(App).use(createPinia()).use(makeRouter()).mount('#app');
