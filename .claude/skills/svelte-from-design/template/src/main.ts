import { mount } from 'svelte';
// CSS order matters: design-system base first, component CSS (imported by the components), then surfaces, app and theme overrides last.
import './styles/global.css';
import './styles/layout.css';
import App from './App.svelte';
import './styles/surfaces.css';
import './styles/app.css';
import './styles/theme.css';
import { applyTheme } from './lib/theme/applyTheme';
import { language } from './lib/stores/language.svelte';

// All colours, fonts and shapes come from src/design.config.json.
applyTheme();
language.set(language.current);

export default mount(App, { target: document.getElementById('app')! });
