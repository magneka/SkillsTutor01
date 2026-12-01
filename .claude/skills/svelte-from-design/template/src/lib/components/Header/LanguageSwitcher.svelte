<script lang="ts">
  import { t } from '../../i18n/i18n.svelte';
  import { language } from '../../stores/language.svelte';
  import { config, type Language } from '../../theme/config';
  import Icon from '../Icon/Icon.svelte';
  import './Header.css';

  // The language lives in the language store; every {t(...)} re-renders on change (no reload).
</script>

<label class="lang-switch">
  <Icon name="globe" />
  <span class="sr-only">{t('app.language')}</span>
  <select value={language.current} onchange={(e) => language.set(e.currentTarget.value as Language)}>
    {#each config.i18n.languages as l (l)}<option value={l}>{t(`lang.${l}`)}</option>{/each}
  </select>
</label>
