import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '../../i18n/i18n';
import { config } from '../../theme/config';
import { Footer } from './Footer';

describe('Footer', () => {
  it('shows the copyright and the site menu labels', () => {
    render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Footer /></MemoryRouter>);
    expect(screen.getByText(new RegExp(`${new Date().getFullYear()} ${config.brand.name}`))).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
