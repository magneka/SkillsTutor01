import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from '../Icon/Icon';
import './Buttons.css';

export type Variant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  appearance?: 'solid' | 'outline' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  iconRight?: IconName;
  /** Icon-only button: give it an aria-label. */
  iconOnly?: boolean;
  loading?: boolean;
  block?: boolean;
  /** Hover message (tooltip). */
  tooltip?: string;
  children?: ReactNode;
}

export function Button({ variant = 'primary', appearance = 'solid', size = 'md', icon, iconRight, iconOnly, loading, block, tooltip, className, children, type = 'button', ...rest }: ButtonProps) {
  const cls = ['btn', variant !== 'primary' && `btn-${variant}`, appearance !== 'solid' && `btn-${appearance}`, size !== 'md' && `btn-${size}`,
    iconOnly && 'btn-icon', block && 'btn-block', loading && 'is-loading', className].filter(Boolean).join(' ');
  return (
    <button type={type} className={cls} data-tip={tooltip} aria-busy={loading || undefined} {...rest}>
      {icon && <Icon name={icon} />}{children}{iconRight && <Icon name={iconRight} />}
    </button>
  );
}
