import type { ReactNode } from 'react';

/** Page wrapper and demo blocks in the design system's showcase style. */
export function PageShell({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="container-xl page">
      <section className="ds-section">
        <h1>{title}</h1>
        {intro && <p className="lead page-intro">{intro}</p>}
        {children}
      </section>
    </div>
  );
}

export function Demo({ title, row, children }: { title?: string; row?: boolean; children: ReactNode }) {
  return (
    <>
      {title && <h3>{title}</h3>}
      <div className={['demo', row && 'demo-row', 'mb-5'].filter(Boolean).join(' ')} style={{ borderRadius: 'var(--radius-lg)' }}>{children}</div>
    </>
  );
}
