import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import './Forms.css';

interface FieldBase { label: ReactNode; help?: ReactNode; error?: ReactNode; required?: boolean; disabled?: boolean; className?: string }

/** Label above, help text below; an error replaces the help text. Disabled greys out label, help and control. */
export function FieldShell({ id, label, help, error, required, disabled, className, children }: FieldBase & { id: string; children: ReactNode }) {
  return (
    <div className={['field', error ? 'is-invalid' : '', disabled ? 'is-disabled' : '', className].filter(Boolean).join(' ')}>
      <label className="field-label" htmlFor={id}>{label}{required && <span className="req" aria-hidden="true">*</span>}</label>
      {children}
      {help && <small className="field-help" id={`${id}-h`}>{help}</small>}
      {error && <small className="field-error" id={`${id}-e`} role="alert">{error}</small>}
    </div>
  );
}

const describedBy = (id: string, help?: ReactNode, error?: ReactNode) => [help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;

export interface TextFieldProps extends FieldBase, Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: string;
  onChange: (value: string) => void;
}
export function TextField({ label, help, error, required, disabled, className, value, onChange, id, type = 'text', ...rest }: TextFieldProps) {
  const auto = useId(), fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} help={help} error={error} required={required} disabled={disabled} className={className}>
      <input id={fid} type={type} value={value} required={required} disabled={disabled} aria-invalid={!!error} aria-describedby={describedBy(fid, help, error)}
        onChange={(e) => onChange(e.target.value)} {...rest} />
    </FieldShell>
  );
}

export interface SelectFieldProps extends FieldBase, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  value: string | string[];
  options: { value: string; label: string }[];
  placeholder?: string;
  onChange: (value: string | string[]) => void;
}
export function SelectField({ label, help, error, required, disabled, className, value, options, placeholder, onChange, id, multiple, ...rest }: SelectFieldProps) {
  const auto = useId(), fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} help={help} error={error} required={required} disabled={disabled} className={className}>
      <select id={fid} value={value} multiple={multiple} required={required} disabled={disabled} aria-invalid={!!error} aria-describedby={describedBy(fid, help, error)}
        onChange={(e) => onChange(multiple ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value)} {...rest}>
        {placeholder && !multiple && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldShell>
  );
}

export interface TextAreaFieldProps extends FieldBase, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  value: string;
  onChange: (value: string) => void;
}
export function TextAreaField({ label, help, error, required, disabled, className, value, onChange, id, ...rest }: TextAreaFieldProps) {
  const auto = useId(), fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} help={help} error={error} required={required} disabled={disabled} className={className}>
      <textarea id={fid} value={value} required={required} disabled={disabled} aria-invalid={!!error} aria-describedby={describedBy(fid, help, error)}
        onChange={(e) => onChange(e.target.value)} {...rest} />
    </FieldShell>
  );
}
