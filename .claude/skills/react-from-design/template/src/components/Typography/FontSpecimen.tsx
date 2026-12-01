import type { ReactNode } from 'react';
import './Typography.css';

const NAMES: Record<number, string> = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

export interface FontSpecimenProps { family: string; role: ReactNode; weights?: number[]; italic?: boolean; sample?: string }

/** Shows a font in every available weight, with italics. */
export function FontSpecimen({ family, role, weights = [400, 700], italic = true, sample = 'The quick brown fox jumps over the lazy dog' }: FontSpecimenProps) {
  const ff = `'${family}'`;
  return (
    <div className="font-card">
      <h3 className="mt-0">{family}</h3>
      <p className="font-role">{role}</p>
      <div className="specimen" style={{ fontFamily: ff }}>Aa Gg 123</div>
      <div className="weights">
        {weights.flatMap((w) => [
          <div key={w} style={{ fontFamily: ff, fontWeight: w }}><small>{w} {NAMES[w]}</small><span>{sample}</span></div>,
          ...(italic ? [<div key={`${w}i`} style={{ fontFamily: ff, fontWeight: w, fontStyle: 'italic' }}><small>{w} Italic</small><span>{sample}</span></div>] : []),
        ])}
      </div>
    </div>
  );
}
