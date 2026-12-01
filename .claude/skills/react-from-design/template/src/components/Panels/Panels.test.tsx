import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Panel } from './Panel';
import { Alert } from './Alert';
import { Jumbotron } from './Jumbotron';

describe('Panel', () => {
  it('renders header, body, footer and the site surface class', () => {
    const { container } = render(<Panel variant="primary" surface={2} title="Title" footer="Foot">Body</Panel>);
    expect(container.firstChild).toHaveClass('panel', 'panel-primary', 'surface-2');
    expect(screen.getByText('Title')).toHaveClass('panel-header');
    expect(screen.getByText('Foot')).toHaveClass('panel-footer');
  });
});

describe('Alert', () => {
  it('can be dismissed', async () => {
    const onDismiss = vi.fn();
    render(<Alert type="danger" title="Error" dismissible onDismiss={onDismiss}>Failed</Alert>);
    expect(screen.getByRole('alert')).toHaveClass('alert-danger');
    await userEvent.click(screen.getByRole('button'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('Jumbotron', () => {
  it('uses h1 for the full-width hero and h2 otherwise', () => {
    render(<><Jumbotron full variant="soft" title="Hero" /><Jumbotron size="sm" title="Small" /></>);
    expect(screen.getByRole('heading', { level: 1, name: 'Hero' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Small' }).closest('section')).toHaveClass('jumbotron-sm');
  });
});
