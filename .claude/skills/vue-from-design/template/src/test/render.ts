import { render, type RenderOptions } from '@testing-library/vue';
import { getActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import { makeRouter } from '../router';

/** Renders with the test's Pinia and, when `path` is given, a memory router already at that route. */
export async function renderApp<C>(component: C, options: RenderOptions<C> & { path?: string } = {}) {
  const { path, global, ...rest } = options;
  const plugins: unknown[] = [getActivePinia()];
  let router: ReturnType<typeof makeRouter> | undefined;
  if (path !== undefined) {
    router = makeRouter(createMemoryHistory());
    plugins.push(router);
    await router.push(path);
    await router.isReady();
  }
  const result = render(component, { ...rest, global: { ...global, plugins: [...plugins, ...(global?.plugins ?? [])] as never } });
  return { ...result, router };
}
