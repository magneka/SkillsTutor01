import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { applyTheme } from './app/theme/apply-theme';

// All colours, fonts and shapes come from src/design.config.json.
// The CSS order (design system → components → surfaces → app → theme) is set in angular.json "styles".
applyTheme();

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
