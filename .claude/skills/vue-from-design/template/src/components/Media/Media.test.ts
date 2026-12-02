import { render, screen, fireEvent } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MediaCard from './MediaCard.vue';
import Lightbox from './Lightbox.vue';
import ContextMenu from './ContextMenu.vue';

describe('MediaCard', () => {
  it('opens on click and reports right clicks', async () => {
    const onOpen = vi.fn(), onMenu = vi.fn();
    render(MediaCard, { props: { src: 'data:,', alt: 'Alt', title: 'Title', caption: 'Cap', variant: 'framed', onOpen, onMenu } });
    await userEvent.click(screen.getByRole('button'));
    await fireEvent.contextMenu(screen.getByRole('button'), { clientX: 10, clientY: 20 });
    expect(onOpen).toHaveBeenCalled();
    expect(onMenu).toHaveBeenCalledWith(10, 20);
    expect(screen.getByRole('figure')).toHaveClass('media-framed');
  });
});

describe('Lightbox', () => {
  it('steps through images', async () => {
    const onIndex = vi.fn();
    const images = [{ src: 'a', alt: 'A', title: 'A' }, { src: 'b', alt: 'B', title: 'B' }];
    render(Lightbox, { props: { images, index: 0, 'onUpdate:index': onIndex } });
    await userEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });
});

describe('ContextMenu', () => {
  it('selects an item and closes', async () => {
    const onSelect = vi.fn(), onClose = vi.fn();
    render(ContextMenu, { props: { at: { x: 5, y: 5 }, items: [{ id: 'open', label: 'Open' }], onSelect, onClose } });
    await userEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledWith('open');
    expect(onClose).toHaveBeenCalled();
  });
});
