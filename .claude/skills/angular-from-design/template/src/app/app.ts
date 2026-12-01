import { Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { SPRITE } from './components/icon/icons';
import { TopMenu } from './components/header/top-menu';
import { Footer } from './components/footer/footer';
import { Toaster } from './components/panels/toaster';
import { LoadingOverlay } from './components/spinner/loading-overlay';
import { commonText } from './i18n/i18n';

@Component({
  selector: 'ds-root',
  imports: [RouterOutlet, TopMenu, Footer, Toaster, LoadingOverlay],
  templateUrl: './app.html',
})
export class App {
  protected readonly t = commonText();
  /** One SVG sprite for every icon (static markup from icons.ts, not user input, so it is safe to trust). */
  protected readonly sprite = inject(DomSanitizer).bypassSecurityTrustHtml(SPRITE);
}
