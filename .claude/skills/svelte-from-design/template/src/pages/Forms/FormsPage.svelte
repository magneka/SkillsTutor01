<script lang="ts">
  import TextField from '../../lib/components/Forms/TextField.svelte';
  import SelectField from '../../lib/components/Forms/SelectField.svelte';
  import TextAreaField from '../../lib/components/Forms/TextAreaField.svelte';
  import ChoiceGroup from '../../lib/components/Forms/ChoiceGroup.svelte';
  import DualList from '../../lib/components/Forms/DualList.svelte';
  import FormAlert from '../../lib/components/Forms/FormAlert.svelte';
  import Button from '../../lib/components/Buttons/Button.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createFormsPage, PEOPLE, COLUMNS } from './forms.svelte';

  const page = createFormsPage();
  const { t, form, err, set } = page;
  const v = $derived(form.values);
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <div class="demo mb-5" style="border-radius:var(--radius-lg)">
    <form novalidate onsubmit={page.submit}>
      <FormAlert count={form.errorCount} />
      <Row>
        <Col xs={12} md={6}><TextField label={t('name')} required help={t('nameH')} error={err('name')} value={v.name} onChange={set('name')} autocomplete="name" /></Col>
        <Col xs={12} md={6}><TextField label={t('email')} type="email" required help={t('emailH')} error={err('email')} value={v.email} onChange={set('email')} autocomplete="email" /></Col>
        <Col xs={12} md={6}><TextField label={t('password')} type="password" required help={t('passwordH')} error={err('password')} value={v.password} onChange={set('password')} autocomplete="new-password" /></Col>
        <Col xs={12} md={6}><TextField label={t('phone')} type="tel" help={t('phoneH')} error={err('phone')} value={v.phone} onChange={set('phone')} /></Col>
        <Col xs={12} md={4}><TextField label={t('team')} type="number" min={1} max={500} help={t('teamH')} error={err('team')} value={v.team} onChange={set('team')} /></Col>
        <Col xs={12} md={4}><TextField label={t('start')} type="date" required help={t('startH')} error={err('start')} value={v.start} onChange={set('start')} /></Col>
        <Col xs={12} md={4}><TextField label={t('website')} type="url" placeholder="https://" help={t('websiteH')} error={err('website')} value={v.website} onChange={set('website')} /></Col>
        <Col xs={12} md={6}><SelectField label={t('country')} required placeholder={t('choose')} help={t('countryH')} error={err('country')} value={v.country} onChange={set('country')}
          options={['no', 'se', 'dk', 'fi'].map((c) => ({ value: c, label: t(`c.${c}`) }))} /></Col>
        <Col xs={12} md={6}><SelectField label={t('skills')} multiple help={t('skillsH')} value={v.skills} onChange={set('skills')}
          options={['Design', 'Frontend', 'Backend', 'Data', 'DevOps'].map((x) => ({ value: x, label: x }))} /></Col>
        <Col xs={12}><DualList label={t('members')} required labels={[t('people'), t('teamList')]} help={t('membersH')} error={err('members')}
          value={v.members} onChange={set('members')} onBlur={() => form.touch('members')} options={PEOPLE.map((p) => ({ value: p, label: p }))} /></Col>
        <Col xs={12}><TextAreaField label={t('message')} required help={t('messageH')} error={err('message')} value={v.message} onChange={set('message')} /></Col>
        <Col xs={12} md={4}><ChoiceGroup type="radio" legend={t('contact')} required help={t('contactH')} error={err('contact')} value={v.contact} onChange={set('contact')}
          options={['email', 'phone', 'none'].map((c) => ({ value: c, label: t(`ct.${c}`) }))} /></Col>
        <Col xs={12} md={4}><ChoiceGroup type="checkbox" legend={t('interests')} value={v.interests} onChange={set('interests')}
          options={['news', 'events', 'product'].map((c) => ({ value: c, label: t(`i.${c}`) }))} /></Col>
        <Col xs={12} md={4}>
          <ChoiceGroup type="switch" legend={t('prefs')} value={v.prefs} onChange={set('prefs')} options={[{ value: 'dark', label: t('dark') }]} />
          <ChoiceGroup type="checkbox" legend={t('terms')} required error={err('terms')} value={v.terms} onChange={set('terms')} options={[{ value: 'yes', label: t('terms') }]} />
        </Col>
      </Row>
      <div class="d-flex gap-3 flex-wrap">
        <Button type="submit" disabled={!form.isValid}>{t('common:actions.save')}</Button>
        <Button appearance="outline" onclick={page.reset}>{t('common:actions.reset')}</Button>
        <Button appearance="ghost" onclick={page.cancel}>{t('common:actions.cancel')}</Button>
      </div>
    </form>
  </div>
  <Demo title={t('dualTitle')}>
    <p>{t('dualIntro')}</p>
    <Row>
      <Col xs={12} lg={6}><DualList label={t('cols')} ordered labels={[t('hidden'), t('shown')]} help={t('colsH')} value={page.columns} onChange={page.setColumns}
        options={[...COLUMNS.map((c) => ({ value: c, label: t(`col.${c}`), locked: c === 'id' })), { value: 'salary', label: t('col.salary'), disabled: true }]} /></Col>
      <Col xs={12} lg={6}><DualList label={t('perms')} disabled labels={[t('availableP'), t('granted')]} help={t('permsH')} value={['write', 'share']}
        options={['read', 'write', 'delete', 'share', 'admin'].map((p) => ({ value: p, label: t(`perm.${p}`) }))} /></Col>
    </Row>
  </Demo>
  <Demo title={t('states')}>
    <Row>
      <Col xs={12} md={6}><TextField label={t('username')} required help={t('usernameH')} error={t('common:form.minLength', { n: 3 })} value="ab" /></Col>
      <Col xs={12} md={6}><TextField label={t('org')} disabled help={t('orgH')} value={t('orgV')} /></Col>
      <Col xs={12} md={6}><SelectField label={t('planL')} disabled help={t('planH')} value="b" options={[{ value: 'b', label: 'Business' }]} /></Col>
      <Col xs={12} md={6}><ChoiceGroup type="checkbox" legend={t('interests')} disabled value={['news']} options={[{ value: 'news', label: t('i.news') }]} /></Col>
    </Row>
  </Demo>
</PageShell>
