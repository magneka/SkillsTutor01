import { TextField, SelectField, TextAreaField } from '../../components/Forms/Field';
import { ChoiceGroup } from '../../components/Forms/ChoiceGroup';
import { DualList } from '../../components/Forms/DualList';
import { FormAlert } from '../../components/Forms/FormAlert';
import { Button } from '../../components/Buttons/Button';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell, Demo } from '../Section';
import { useFormsPage } from './useFormsPage';

const PEOPLE = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Margaret Hamilton', 'Barbara Liskov', 'Dennis Ritchie', 'Radia Perlman', 'Katherine Johnson', 'Donald Knuth', 'Hedy Lamarr'];
const COLUMNS = ['id', 'name', 'role', 'status', 'projects', 'joined', 'email', 'phone', 'location'];

export default function FormsPage() {
  const { t, form, err, submit, reset, cancel, errorCount, columns, setColumns } = useFormsPage();
  const { values: v, setValue } = form;
  const s = (k: keyof typeof v) => (val: string | string[]) => setValue(k, val as never);
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <div className="demo mb-5" style={{ borderRadius: 'var(--radius-lg)' }}>
        <form noValidate onSubmit={submit}>
          <FormAlert count={errorCount} />
          <Row>
            <Col xs={12} md={6}><TextField label={t('name')} required help={t('nameH')} error={err('name')} value={v.name} onChange={s('name')} autoComplete="name" /></Col>
            <Col xs={12} md={6}><TextField label={t('email')} type="email" required help={t('emailH')} error={err('email')} value={v.email} onChange={s('email')} autoComplete="email" /></Col>
            <Col xs={12} md={6}><TextField label={t('password')} type="password" required help={t('passwordH')} error={err('password')} value={v.password} onChange={s('password')} autoComplete="new-password" /></Col>
            <Col xs={12} md={6}><TextField label={t('phone')} type="tel" help={t('phoneH')} error={err('phone')} value={v.phone} onChange={s('phone')} /></Col>
            <Col xs={12} md={4}><TextField label={t('team')} type="number" min={1} max={500} help={t('teamH')} error={err('team')} value={v.team} onChange={s('team')} /></Col>
            <Col xs={12} md={4}><TextField label={t('start')} type="date" required help={t('startH')} error={err('start')} value={v.start} onChange={s('start')} /></Col>
            <Col xs={12} md={4}><TextField label={t('website')} type="url" placeholder="https://" help={t('websiteH')} error={err('website')} value={v.website} onChange={s('website')} /></Col>
            <Col xs={12} md={6}><SelectField label={t('country')} required placeholder={t('choose')} help={t('countryH')} error={err('country')} value={v.country} onChange={s('country')}
              options={['no', 'se', 'dk', 'fi'].map((c) => ({ value: c, label: t(`c.${c}`) }))} /></Col>
            <Col xs={12} md={6}><SelectField label={t('skills')} multiple help={t('skillsH')} value={v.skills} onChange={s('skills')}
              options={['Design', 'Frontend', 'Backend', 'Data', 'DevOps'].map((x) => ({ value: x, label: x }))} /></Col>
            <Col xs={12}><DualList label={t('members')} required labels={[t('people'), t('teamList')]} help={t('membersH')} error={err('members')}
              value={v.members} onChange={s('members')} onBlur={() => form.touch('members')} options={PEOPLE.map((p) => ({ value: p, label: p }))} /></Col>
            <Col xs={12}><TextAreaField label={t('message')} required help={t('messageH')} error={err('message')} value={v.message} onChange={s('message')} /></Col>
            <Col xs={12} md={4}><ChoiceGroup type="radio" legend={t('contact')} required help={t('contactH')} error={err('contact')} value={v.contact} onChange={s('contact')}
              options={['email', 'phone', 'none'].map((c) => ({ value: c, label: t(`ct.${c}`) }))} /></Col>
            <Col xs={12} md={4}><ChoiceGroup type="checkbox" legend={t('interests')} value={v.interests} onChange={s('interests')}
              options={['news', 'events', 'product'].map((c) => ({ value: c, label: t(`i.${c}`) }))} /></Col>
            <Col xs={12} md={4}>
              <ChoiceGroup type="switch" legend={t('prefs')} value={v.prefs} onChange={s('prefs')} options={[{ value: 'dark', label: t('dark') }]} />
              <ChoiceGroup type="checkbox" legend={t('terms')} required error={err('terms')} value={v.terms} onChange={s('terms')} options={[{ value: 'yes', label: t('terms') }]} />
            </Col>
          </Row>
          <div className="d-flex gap-3 flex-wrap">
            <Button type="submit" disabled={!form.isValid}>{t('common:actions.save')}</Button>
            <Button appearance="outline" onClick={reset}>{t('common:actions.reset')}</Button>
            <Button appearance="ghost" onClick={cancel}>{t('common:actions.cancel')}</Button>
          </div>
        </form>
      </div>
      <Demo title={t('dualTitle')}>
        <p>{t('dualIntro')}</p>
        <Row>
          <Col xs={12} lg={6}><DualList label={t('cols')} ordered labels={[t('hidden'), t('shown')]} help={t('colsH')} value={columns} onChange={setColumns}
            options={[...COLUMNS.map((c) => ({ value: c, label: t(`col.${c}`), locked: c === 'id' })), { value: 'salary', label: t('col.salary'), disabled: true }]} /></Col>
          <Col xs={12} lg={6}><DualList label={t('perms')} disabled labels={[t('availableP'), t('granted')]} help={t('permsH')} value={['write', 'share']} onChange={() => {}}
            options={['read', 'write', 'delete', 'share', 'admin'].map((p) => ({ value: p, label: t(`perm.${p}`) }))} /></Col>
        </Row>
      </Demo>
      <Demo title={t('states')}>
        <Row>
          <Col xs={12} md={6}><TextField label={t('username')} required help={t('usernameH')} error={t('common:form.minLength', { n: 3 })} value="ab" onChange={() => {}} /></Col>
          <Col xs={12} md={6}><TextField label={t('org')} disabled help={t('orgH')} value={t('orgV')} onChange={() => {}} /></Col>
          <Col xs={12} md={6}><SelectField label={t('planL')} disabled help={t('planH')} value="b" options={[{ value: 'b', label: 'Business' }]} onChange={() => {}} /></Col>
          <Col xs={12} md={6}><ChoiceGroup type="checkbox" legend={t('interests')} disabled value={['news']} onChange={() => {}} options={[{ value: 'news', label: t('i.news') }]} /></Col>
        </Row>
      </Demo>
    </PageShell>
  );
}
