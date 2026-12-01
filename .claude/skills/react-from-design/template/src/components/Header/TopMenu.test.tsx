import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import '../../i18n/i18n';
import { makeStore } from '../../reduxstore/store';
import { TopMenu } from './TopMenu';

const setup = (path = '/forms') => {
  const store = makeStore();
  render(<Provider store={store}><MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><TopMenu /></MemoryRouter></Provider>);
  return store;
};

describe('TopMenu', () => {
  it('marks the group of the current page and opens dropdowns', async () => {
    setup('/forms');
    const group = screen.getByRole('button', { name: /Komponenter/ });
    expect(group).toHaveAttribute('aria-current', 'page');
    await userEvent.click(group);
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Skjema' })).toHaveAttribute('aria-current', 'page');
  });
  it('switches language through the store', async () => {
    const store = setup('/');
    await userEvent.selectOptions(screen.getByRole('combobox'), 'en');
    expect(store.getState().language.language).toBe('en');
  });
  it('toggles the mobile menu', async () => {
    setup('/');
    const btn = screen.getAllByRole('button')[0];
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });
});
