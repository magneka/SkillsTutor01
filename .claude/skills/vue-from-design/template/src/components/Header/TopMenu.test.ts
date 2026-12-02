import { screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { useLanguageStore } from '../../stores/language/language';
import { renderApp } from '../../test/render';
import TopMenu from './TopMenu.vue';

describe('TopMenu', () => {
  afterEach(() => useLanguageStore().setLanguage('nb'));
  it('marks the group of the current page and opens dropdowns', async () => {
    await renderApp(TopMenu, { path: '/forms' });
    const group = screen.getByRole('button', { name: /Komponenter/ });
    expect(group).toHaveAttribute('aria-current', 'page');
    await userEvent.click(group);
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Skjema' })).toHaveAttribute('aria-current', 'page');
  });
  it('switches language through the store, and the menu follows', async () => {
    await renderApp(TopMenu, { path: '/' });
    await userEvent.selectOptions(screen.getByRole('combobox'), 'en');
    expect(useLanguageStore().language).toBe('en');
    expect(await screen.findByRole('button', { name: /Components/ })).toBeInTheDocument();
  });
  it('toggles the mobile menu', async () => {
    await renderApp(TopMenu, { path: '/' });
    const btn = screen.getAllByRole('button')[0];
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });
});
