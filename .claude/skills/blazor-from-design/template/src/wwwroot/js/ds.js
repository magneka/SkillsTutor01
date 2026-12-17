// The few browser APIs Blazor can't reach on its own (C# calls them through IJSRuntime: "ds.<name>").
// Plain script, no build step. Everything else — state, rendering, events — is C#.
(() => {
  const outside = new WeakMap();
  window.ds = {
    /** Header indicator style and <html lang>. */
    init(indicator) { document.body.dataset.indicator = indicator; },
    setLang(lang) { document.documentElement.lang = lang; },

    /** Makes the page inert (and busy) while the loading overlay shows. */
    setInert(id, on) {
      const el = document.getElementById(id); if (!el) return;
      el.inert = on;
      if (on) el.setAttribute('aria-busy', 'true'); else el.removeAttribute('aria-busy');
    },

    /** Native <dialog>: showModal/close. Escape and a click on the backdrop call ref.OnDialogCancel(). */
    dialog(el, open, ref) {
      if (!el) return;
      if (!el.__ds) {
        el.__ds = true;
        el.addEventListener('cancel', (e) => { e.preventDefault(); ref?.invokeMethodAsync('OnDialogCancel'); });
        el.addEventListener('click', (e) => { if (e.target === el) ref?.invokeMethodAsync('OnDialogCancel'); });
      }
      if (open && !el.open) el.showModal(); else if (!open && el.open) el.close();
    },

    /** Blazor can't prevent the default of some keys only: do it here (e.g. arrows in a listbox, but not Tab). With a selector: only for keys on matching elements inside el. */
    preventKeys(el, keys, selector) {
      if (!el || el.__dsKeys) return;
      el.__dsKeys = keys;
      el.addEventListener('keydown', (e) => {
        if (selector && !e.target.matches?.(selector)) return;
        const k = (e.ctrlKey || e.metaKey) && e.key.length === 1 ? `Ctrl+${e.key.toUpperCase()}` : e.shiftKey && e.key === 'F10' ? 'Shift+F10' : e.key;
        if (el.__dsKeys.includes(k)) e.preventDefault();
      });
    },

    /** Calls ref[method]() on a click outside el or on Escape (dropdowns, context menus). */
    onOutside(el, ref, method) {
      if (!el || outside.has(el)) return;
      const click = (e) => { if (!el.contains(e.target)) ref.invokeMethodAsync(method); };
      const key = (e) => { if (e.key === 'Escape') ref.invokeMethodAsync(method); };
      document.addEventListener('mousedown', click); document.addEventListener('keydown', key);
      outside.set(el, () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key); });
    },
    offOutside(el) { outside.get(el)?.(); outside.delete(el); },

    /** Calls ref[method]() when focus leaves el (not when it moves inside it). */
    onFocusLeave(el, ref, method) {
      if (!el || el.__dsLeave) return;
      el.__dsLeave = true;
      el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) ref.invokeMethodAsync(method); });
    },

    scrollIntoView(id) { document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' }); },
    focusFirst(el, selector) { el?.querySelector(selector)?.focus(); },
    /** Like focusFirst, after the current render batch (e.g. once a dialog has closed and given focus back). */
    focusSoon(el, selector) { setTimeout(() => el?.querySelector(selector)?.focus(), 0); },

    /** Board drop: the id of the first card (other than id) in the cell under the pointer whose middle is below y, or null (last). */
    cardBefore(x, y, id) {
      const cell = document.elementFromPoint(x, y)?.closest('.board-cell');
      const card = [...(cell?.querySelectorAll('.board-card') ?? [])].find((c) => c.dataset.id !== id && y < c.getBoundingClientRect().top + c.offsetHeight / 2);
      return card?.dataset.id ?? null;
    },
    rect(el) { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; },

    /** Keeps a positioned menu inside the viewport and focuses its first item. */
    placeMenu(el, x, y) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`;
      el.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
      el.querySelector('button')?.focus();
    },

    download(href, name) { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); },
    async copy(text) { try { await navigator.clipboard?.writeText(text); return true; } catch { return false; } },
  };

  // Firefox only starts a drag when data is set.
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.('[draggable=true]') && e.dataTransfer) e.dataTransfer.setData('text/plain', ''); });
  document.addEventListener('click', (e) => { if (e.target.closest?.('#blazor-error-ui .dismiss')) document.getElementById('blazor-error-ui').style.display = 'none'; });
})();
