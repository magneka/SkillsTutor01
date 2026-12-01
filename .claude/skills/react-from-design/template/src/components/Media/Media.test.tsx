import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MediaCard } from './MediaCard';
import { Lightbox } from './Lightbox';
import { ContextMenu } from './ContextMenu';

describe('MediaCard', () => {
  it('opens on click and reports right clicks', async () => {
    const onOpen = vi.fn(), onMenu = vi.fn();
    render(<MediaCard src="data:," alt="Alt" title="Title" caption="Cap" variant="framed" onOpen={onOpen} onMenu={onMenu} />);
    await userEvent.click(screen.getByRole('button'));
    fireEvent.contextMenu(screen.getByRole('button'), { clientX: 10, clientY: 20 });
    expect(onOpen).toHaveBeenCalled();
    expect(onMenu).toHaveBeenCalledWith(10, 20);
    expect(screen.getByRole('figure')).toHaveClass('media-framed');
  });
});

describe('Lightbox', () => {
  it('steps through images', async () => {
    const onIndex = vi.fn();
    const imgs = [{ src: 'a', alt: 'A', title: 'A' }, { src: 'b', alt: 'B', title: 'B' }];
    render(<Lightbox images={imgs} index={0} onIndex={onIndex} onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });
});

describe('ContextMenu', () => {
  it('selects an item and closes', async () => {
    const onSelect = vi.fn(), onClose = vi.fn();
    render(<ContextMenu at={{ x: 5, y: 5 }} items={[{ id: 'open', label: 'Open' }]} onSelect={onSelect} onClose={onClose} />);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledWith('open');
    expect(onClose).toHaveBeenCalled();
  });
});
