import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { ButtonGroup } from './ButtonGroup';

describe('Button', () => {
  it('builds classes from variant, appearance and size', () => {
    render(<Button variant="danger" appearance="outline" size="lg" tooltip="Careful">Delete</Button>);
    const b = screen.getByRole('button', { name: 'Delete' });
    expect(b).toHaveClass('btn', 'btn-danger', 'btn-outline', 'btn-lg');
    expect(b).toHaveAttribute('data-tip', 'Careful');
  });
  it('shows the loading state and stays clickable only when enabled', async () => {
    const onClick = vi.fn();
    render(<><Button loading onClick={onClick}>Save</Button><Button disabled onClick={onClick}>Off</Button></>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('is-loading');
    await userEvent.click(screen.getByRole('button', { name: 'Off' }));
    expect(onClick).not.toHaveBeenCalled();
  });
  it('groups buttons', () => {
    render(<ButtonGroup label="View"><Button>Day</Button></ButtonGroup>);
    expect(screen.getByRole('group', { name: 'View' })).toHaveClass('btn-group');
  });
});
