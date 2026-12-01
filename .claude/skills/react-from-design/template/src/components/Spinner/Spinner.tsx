import './Spinner.css';

export interface SpinnerProps { size?: 'sm' | 'md' | 'lg'; color?: 'primary' | 'accent' | 'secondary'; variant?: 'ring' | 'dots'; label?: string }

export function Spinner({ size = 'md', color = 'primary', variant = 'ring', label = 'Loading' }: SpinnerProps) {
  if (variant === 'dots') return <span className="dots" role="status" aria-label={label}><i /><i /><i /></span>;
  const cls = ['spinner', size !== 'md' && `spinner-${size}`, color !== 'primary' && `spinner-${color}`].filter(Boolean).join(' ');
  return <span className={cls} role="status" aria-label={label} />;
}
