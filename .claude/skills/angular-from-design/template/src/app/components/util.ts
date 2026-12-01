import { TemplateRef } from '@angular/core';

let counter = 0;
/** Unique DOM id for label/aria wiring. */
export const uniqueId = (prefix = 'ds') => `${prefix}${++counter}`;

/** Text or a template (Angular's equivalent of a render prop / slot). */
export type Content = string | TemplateRef<unknown>;
export const asTemplate = (c: Content | null | undefined): TemplateRef<unknown> | null => (c instanceof TemplateRef ? c : null);

/** Joins truthy class names. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Input transform: "" / "true" / true → true (lets you write <x block> in templates). */
export const flag = (v: unknown): boolean => v === '' || v === true || v === 'true';
