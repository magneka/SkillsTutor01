// Live forms: form[data-live-form data-validate=url]. Every change posts the form to the server, which stores the draft
// (session) and returns all errors, translated: { valid, errors: { field: message } }.
// Errors show only for touched fields; Save (the submit button without formaction) is enabled only when the form is valid.
import { $, $$, esc, icon, fill } from './dom.js';

function setError(wrap, msg) {
  const id = wrap.dataset.fieldId;
  wrap.classList.toggle('is-invalid', !!msg);
  let err = wrap.querySelector(':scope > .field-error');
  if (msg && !err) {
    err = document.createElement('small');
    err.className = 'field-error';
    err.id = `${id}-e`;
    err.setAttribute('role', 'alert');
    wrap.append(err);
  }
  if (msg) err.textContent = msg; else err?.remove();
  const help = wrap.querySelector(':scope > .field-help');
  const described = [help?.id, msg && `${id}-e`].filter(Boolean).join(' ');
  const controls = wrap.querySelector('.dual-list') ? $$('.dl-b .dl-list', wrap) : $$('input:not([type=hidden]):not(.dl-filter), select, textarea', wrap);
  controls.forEach((c) => {
    if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    if (!c.matches('[type=radio],[type=checkbox]')) { if (described) c.setAttribute('aria-describedby', described); else c.removeAttribute('aria-describedby'); }
  });
  if (wrap.matches('fieldset')) { if (described) wrap.setAttribute('aria-describedby', described); else wrap.removeAttribute('aria-describedby'); }
}

function setAlert(form, count) {
  const box = $('[data-form-alert]', form);
  if (!box) return;
  box.innerHTML = count ? `<div class="alert alert-danger form-alert show" role="alert">${icon('alert')}<div><span class="alert-title">${esc(box.dataset.title)}</span><p>${esc(fill(count === 1 ? box.dataset.one : box.dataset.other, { n: count }))}</p></div></div>` : '';
}

export function init(root) {
  $$('form[data-live-form]', root).forEach((form) => {
    const touched = new Set((form.dataset.touched || '').split(',').filter(Boolean));
    const save = $('[type=submit]:not([formaction])', form);
    let timer = 0, seq = 0;

    const validate = async () => {
      const my = ++seq;
      const res = await fetch(form.dataset.validate, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } });
      if (!res.ok || my !== seq) return;
      const { valid, errors } = await res.json();
      if (save) save.disabled = !valid;
      let shown = 0;
      $$('[data-field]', form).forEach((w) => {
        const name = w.dataset.field, msg = touched.has(name) ? errors[name] : null;
        if (msg) shown++;
        setError(w, msg);
      });
      setAlert(form, shown);
      form.dispatchEvent(new CustomEvent('ds:validated', { detail: { valid, errors } }));
    };
    const schedule = (e) => {
      const name = e.target.closest('[data-field]')?.dataset.field;
      if (!name) return;
      touched.add(name);
      clearTimeout(timer);
      timer = setTimeout(validate, 150);
    };
    form.addEventListener('input', schedule);
    form.addEventListener('change', schedule);
    // the dual list counts as touched when focus leaves it
    form.addEventListener('focusout', (e) => { const dl = e.target.closest('.dual-list'); if (dl && !dl.contains(e.relatedTarget)) schedule(e); });
    form.addEventListener('submit', (e) => { if (e.submitter === save && save?.disabled) e.preventDefault(); });
  });
}
