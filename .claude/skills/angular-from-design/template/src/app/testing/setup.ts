import { type Provider, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, type Routes } from '@angular/router';

/** Renders a standalone host component (a test template) and returns small DOM helpers. */
export async function setup<T>(host: Type<T>, opts: { providers?: Provider[]; routes?: Routes } = {}) {
  TestBed.configureTestingModule({ imports: [host], providers: [provideRouter(opts.routes ?? []), ...(opts.providers ?? [])] });
  const fixture = TestBed.createComponent(host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const stable = async () => { fixture.detectChanges(); await fixture.whenStable(); };
  return {
    fixture, el, cmp: fixture.componentInstance, stable,
    $: <E extends Element = HTMLElement>(s: string) => el.querySelector(s) as E,
    $$: <E extends Element = HTMLElement>(s: string) => [...el.querySelectorAll(s)] as E[],
    /** Click and wait for the view to update. */
    click: async (e: Element | null) => { (e as HTMLElement).click(); await stable(); },
    /** Type into an input/textarea (fires "input"). */
    type: async (e: Element | null, value: string) => { (e as HTMLInputElement).value = value; e!.dispatchEvent(new Event('input', { bubbles: true })); await stable(); },
    key: async (e: Element | null, key: string, init: KeyboardEventInit = {}) => { e!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init })); await stable(); },
  };
}
