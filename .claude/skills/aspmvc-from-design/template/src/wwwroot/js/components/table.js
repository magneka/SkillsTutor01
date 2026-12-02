// Data table: the toolbar form submits itself (search after a pause, selects at once) and shows the spinner while loading.
import { $, $$ } from './dom.js';

function loading(form) {
  const body = $('tbody', form), cols = $$('thead th', form).length || 1;
  $('.table-wrap', form)?.setAttribute('aria-busy', 'true');
  const label = form.dataset.loadingLabel || '';
  if (body) body.innerHTML = `<tr><td colspan="${cols}" class="text-center"><span class="spinner" role="status" aria-label="${label}"></span> ${label}</td></tr>`;
}

export function init(root) {
  $$('form[data-table]', root).forEach((form) => {
    const search = $('input[name=q]', form);
    let timer = 0;
    search?.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { sessionStorage.setItem('ds-table-focus', '1'); form.requestSubmit(); }, 400); });
    $$('select', form).forEach((s) => s.addEventListener('change', () => form.requestSubmit()));
    form.addEventListener('submit', () => loading(form));
    if (search && sessionStorage.getItem('ds-table-focus')) {
      sessionStorage.removeItem('ds-table-focus');
      search.focus();
      search.setSelectionRange(search.value.length, search.value.length);
    }
  });
  $$('form[data-table-reload]', root).forEach((f) => f.addEventListener('submit', (e) => {
    e.submitter?.classList.add('is-loading');
    e.submitter?.setAttribute('aria-busy', 'true');
    const table = $('form[data-table]');
    if (table) loading(table);
  }));
}
