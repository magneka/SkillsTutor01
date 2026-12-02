import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import Tabs from './Tabs.vue';

const items = [
  { id: 'a', label: 'One', content: 'First' },
  { id: 'b', label: 'Two', content: 'Second' },
  { id: 'c', label: 'Off', content: 'Never', disabled: true },
];

describe('Tabs', () => {
  it('switches panels on click and ignores disabled tabs', async () => {
    render(Tabs, { props: { label: 'Demo', items, variant: 'bordered', color: 'primary' } });
    expect(screen.getByText('First')).toBeVisible();
    await userEvent.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('tab', { name: 'Off' }));
    expect(screen.queryByText('Never')).not.toBeInTheDocument();
  });
  it('moves with arrow keys and skips disabled tabs', async () => {
    render(Tabs, { props: { label: 'Demo', items } });
    await userEvent.click(screen.getByRole('tab', { name: 'Two' }));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
  });
  it('renders panel content from a named slot', () => {
    render(Tabs, { props: { label: 'Demo', items }, slots: { a: '<b>Rich</b>' } });
    expect(screen.getByText('Rich').tagName).toBe('B');
  });
});
