import { useId, type ReactNode } from 'react';
import './Forms.css';

export interface ChoiceGroupProps {
  type: 'radio' | 'checkbox' | 'switch';
  legend: ReactNode;
  options: { value: string; label: ReactNode; disabled?: boolean }[];
  /** radio: the chosen value; checkbox/switch: the checked values */
  value: string | string[];
  onChange: (value: string | string[]) => void;
  help?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
}

export function ChoiceGroup({ type, legend, options, value, onChange, help, error, required, disabled }: ChoiceGroupProps) {
  const name = useId();
  const checked = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  const toggle = (v: string) => {
    if (type === 'radio') onChange(v);
    else { const arr = Array.isArray(value) ? value : []; onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]); }
  };
  return (
    <fieldset className={['field', error ? 'is-invalid' : '', disabled ? 'is-disabled' : ''].filter(Boolean).join(' ')} disabled={disabled}>
      <legend className="field-label">{legend}{required && <span className="req" aria-hidden="true">*</span>}</legend>
      {options.map((o) => (
        <label key={o.value} className={['check', type === 'switch' && 'switch'].filter(Boolean).join(' ')}>
          <input type={type === 'radio' ? 'radio' : 'checkbox'} role={type === 'switch' ? 'switch' : undefined} name={name} value={o.value}
            checked={checked(o.value)} disabled={disabled || o.disabled} aria-invalid={!!error} onChange={() => toggle(o.value)} />
          {o.label}
        </label>
      ))}
      {help && <small className="field-help">{help}</small>}
      {error && <small className="field-error" role="alert">{error}</small>}
    </fieldset>
  );
}
