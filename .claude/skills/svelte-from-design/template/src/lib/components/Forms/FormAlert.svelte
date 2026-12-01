<script lang="ts">
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import './Forms.css';

  /** Shown on top of a form while it has (touched) invalid fields. */
  let { count }: { count: number } = $props();
</script>

{#if count}
  <div class="alert alert-danger form-alert show" role="alert">
    <Icon name="alert" />
    <div><span class="alert-title">{t('form.errorsTitle')}</span><p>{t('form.errorsCount', { count })}</p></div>
  </div>
{/if}
