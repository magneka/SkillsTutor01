import { FontSpecimen } from '../../components/Typography/FontSpecimen';
import { PageShell, Demo } from '../Section';
import { useTypographyPage } from './useTypographyPage';

export default function TypographyPage() {
  const { t, fonts, note } = useTypographyPage();
  return (
    <PageShell title={t('title')} intro={note}>
      {fonts.map((f) => (
        <FontSpecimen key={f.family} family={f.family} weights={f.weights} role={f.roles.map((r) => t(`r.${r}`)).join(' · ')}
          sample={f.mono ? 'const x = await fetch(url); // 0O 1lI {}' : undefined} />
      ))}
      <Demo title={t('headings')}>
        {(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).map((H) => <H key={H}>{t(H)}</H>)}
        <p className="lead">{t('lead')}</p>
        <p dangerouslySetInnerHTML={{ __html: t('body') }} />
        <blockquote>{t('quote')}</blockquote>
      </Demo>
      <Demo title={t('code')}>
        <pre><code>{`// ${t('code')}\nconst primary = getComputedStyle(document.documentElement)\n  .getPropertyValue('--primary').trim();\ntoast.success(\`Primary: \${primary}\`);`}</code></pre>
      </Demo>
    </PageShell>
  );
}
