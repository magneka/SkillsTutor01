import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { language } from '../../stores/language.svelte';
import { router } from '../../router/router.svelte';
import TopMenu from './TopMenu.svelte';

const setup = (path = '/forms') => { router.path = path; render(TopMenu); };
afterEach(() => { language.set('nb'); router.path = '/'; });

describe('TopMenu', () => {
  it('marks the group of the current page and opens dropdowns', async () => {
    setup('/forms');
    const group = screen.getByRole('button', { name: /Komponenter/ });
    expect(group).toHaveAttribute('aria-current', 'page');
    await userEvent.click(group);
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Skjema' })).toHaveAttribute('aria-current', 'page');
  });
  it('switches language through the store and re-renders the labels', async () => {
    setup('/');
    await userEvent.selectOptions(screen.getByRole('combobox'), 'en');
    expect(language.current).toBe('en');
    expect(screen.getByRole('button', { name: /Components/ })).toBeInTheDocument();
  });
  it('toggles the mobile menu', async () => {
    setup('/');
    const btn = screen.getAllByRole('button')[0];
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });
});
