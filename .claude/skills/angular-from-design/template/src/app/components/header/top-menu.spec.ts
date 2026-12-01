import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet } from '@angular/router';
import { TopMenu } from './top-menu';
import { ALL_PAGES } from '../../navigation';
import { LanguageStore } from '../../store/language.store';
import { setup } from '../../testing/setup';

@Component({ template: '<h1>page</h1>' })
class Dummy {}

@Component({ imports: [TopMenu, RouterOutlet], template: `<ds-top-menu /><router-outlet />` })
class Host {}

const routes = [{ path: '', component: Dummy }, ...ALL_PAGES.map((p) => ({ path: p.path.slice(1), component: Dummy }))];

describe('TopMenu', () => {
  it('navigates and marks the active page', async () => {
    const { $, stable } = await setup(Host, { routes });
    await TestBed.inject(Router).navigateByUrl('/dashboard'); await stable();
    const link = [...document.querySelectorAll<HTMLAnchorElement>('.main-nav a.nav-link')].find((a) => a.getAttribute('href') === '/dashboard');
    expect(link?.getAttribute('aria-current')).toBe('page');
    expect($('.brand').getAttribute('href')).toBe('/');
  });
  it('marks the group of the current page and opens dropdowns', async () => {
    const { $$, stable, click } = await setup(Host, { routes });
    await TestBed.inject(Router).navigateByUrl('/tabs'); await stable();
    const groups = $$('.nav-item.has-sub > .nav-link');
    expect(groups.map((g) => g.getAttribute('aria-current'))).toEqual([null, 'page', null]);
    await click(groups[0]);
    expect(groups[0].getAttribute('aria-expanded')).toBe('true');
    await click(document.body);
    expect(groups[0].getAttribute('aria-expanded')).toBe('false');
  });
  it('switches language through the store and re-renders the labels', async () => {
    const { $, stable } = await setup(Host, { routes });
    expect($('.nav-link').textContent).toContain('Grunnlag');
    const sel = $<HTMLSelectElement>('.lang-switch select');
    sel.value = 'en'; sel.dispatchEvent(new Event('change')); await stable();
    expect(TestBed.inject(LanguageStore).current()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect($('.nav-link').textContent).toContain('Foundations');
  });
  it('toggles the mobile menu', async () => {
    const { $, click } = await setup(Host, { routes });
    await click($('.nav-toggle'));
    expect($('#main-nav').classList).toContain('open');
    expect($('.nav-toggle').getAttribute('aria-expanded')).toBe('true');
  });
});
