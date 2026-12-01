import { createRawSnippet } from 'svelte';

/** A children/footer snippet with plain text, for passing to components in tests. */
export const text = (s: string) => createRawSnippet(() => ({ render: () => `<span>${s}</span>` }));
