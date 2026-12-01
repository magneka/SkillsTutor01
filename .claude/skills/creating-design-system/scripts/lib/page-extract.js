async () => {
  // Runs inside the reference page. Returns real rendered styles as compact JSON.
  // Used by extract.mjs; can also be pasted into chrome-devtools `evaluate_script` as a fallback.
  const cs = el => getComputedStyle(el);
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = 1;
  const ctx = cvs.getContext('2d', { willReadFrequently: true }); const cache = new Map();
  const hex = c => { // any CSS colour (rgb, oklch, color()) -> #RRGGBB, null if transparent
    if (!c || c === 'transparent' || c === 'none' || c.startsWith('url')) return null;
    if (cache.has(c)) return cache.get(c);
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const v = a < 128 ? null : '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    cache.set(c, v); return v;
  };
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), s = cs(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const effBg = el => { for (let e = el; e; e = e.parentElement) { const b = hex(cs(e).backgroundColor); if (b) return b; } return '#FFFFFF'; };
  const SKIPF = /rial|icon|emoji|symbol|fallback|awesome|material|glyph|^-apple|^blinkmacsystem|^system-ui|^ui-/i;
  const latin = new Map(); if (document.fonts) for (const f of document.fonts) { const n = f.family.replace(/["']/g, ''); const r = (f.unicodeRange || 'U+0-10FFFF').split(',').some(x => { const m = x.trim().replace(/^U\+/i, '').split('-'); const lo = parseInt(m[0].replace(/\?/g, '0'), 16), hi = parseInt((m[1] || m[0]).replace(/\?/g, 'F'), 16); return lo <= 0x41 && hi >= 0x41; }); latin.set(n, (latin.get(n) || false) || r); }
  const lc2 = new Map(), hasLatin = f => { if (lc2.has(f)) return lc2.get(f); const t = 'AaBbMmWwQq123'; ctx.font = `40px "${f}", monospace`; const x = ctx.measureText(t).width; ctx.font = `40px "${f}", serif`; const y = ctx.measureText(t).width; const r = Math.abs(x - y) < 0.5; lc2.set(f, r); return r; };
  const fam = ff => (ff.split(',').map(f => f.replace(/["']/g, '').trim()).find(f => f && !SKIPF.test(f) && latin.get(f) !== false && hasLatin(f)) || ff.split(',')[0].replace(/["']/g, '').trim());
  const txt = el => ((el.innerText || el.textContent || '').trim().split('\n')[0] || el.getAttribute('aria-label') || '').trim().slice(0, 40);
  const textEl = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && vis(n.parentElement) ? 1 : 3 }); const n = w.nextNode(); return n ? n.parentElement : el; };
  const pick = el => {
    if (!el) return null; const s0 = cs(el), t = textEl(el), s = cs(t), r = el.getBoundingClientRect(), bw = parseFloat(s0.borderTopWidth), bb = parseFloat(s0.borderBottomWidth);
    return {
      text: txt(el), color: hex(s.color), bg: hex(s0.backgroundColor), effBg: effBg(el),
      bgImage: s0.backgroundImage !== 'none' ? s0.backgroundImage.slice(0, 100) : undefined,
      font: fam(s.fontFamily), size: s.fontSize, weight: s.fontWeight,
      lh: s.lineHeight, ls: s.letterSpacing !== 'normal' ? s.letterSpacing : undefined, tt: s.textTransform !== 'none' ? s.textTransform : undefined,
      deco: s.textDecorationLine !== 'none' ? s.textDecorationLine : undefined, radius: s0.borderRadius !== '0px' ? s0.borderRadius : undefined,
      border: bw ? `${s0.borderTopWidth} ${s0.borderTopStyle} ${hex(s0.borderTopColor)}` : undefined,
      borderBottom: bb && !bw ? `${s0.borderBottomWidth} ${s0.borderBottomStyle} ${hex(s0.borderBottomColor)}` : undefined,
      pad: s0.padding, shadow: s0.boxShadow !== 'none' ? s0.boxShadow.slice(0, 80) : undefined, h: Math.round(r.height), w: Math.round(r.width),
    };
  };
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // --- header / main nav / menu structure ---
  const isVertical = n => { const r = n.getBoundingClientRect(), ls = $$('a', n).filter(vis).slice(0, 4).map(a => a.getBoundingClientRect()); return r.height > 300 && r.width < 380 && r.left < 320 && ls.length >= 3 && Math.abs(ls[0].left - ls[2].left) < 4 && ls[2].top > ls[0].top; };
  const sideNav = $$('nav, [role=navigation], aside').filter(n => vis(n) && !n.closest('header, footer') && isVertical(n)).sort((a, b) => $$('a', b).length - $$('a', a).length)[0];
  const navs = $$('nav, [role=navigation]').filter(n => n.getBoundingClientRect().top < 400 && $$('a,button', n).length > 1);
  const mainNav = navs.sort((a, b) => $$('a', b).length - $$('a', a).length)[0];
  const header = document.querySelector('header, [role=banner], #header, .header, .site-header, .navbar') || mainNav?.parentElement;
  const navRoot = mainNav || header;
  let items = [];
  if (navRoot) {
    const ul = $$('ul', navRoot).find(u => [...u.children].filter(li => li.tagName === 'LI' && li.querySelector('a,button')).length >= 2);
    const lis = ul ? [...ul.children].filter(li => li.tagName === 'LI') : $$('a', navRoot).map(a => a);
    items = lis.slice(0, 9).map(li => {
      const link = li.matches('a,button') ? li : li.querySelector('a,button');
      const kids = li.matches('a') ? [] : [...new Set($$('a', li).filter(a => a !== link).map(txt).filter(Boolean))].slice(0, 8);
      return { el: li, link, label: link ? txt(link) : txt(li), children: kids };
    }).filter(i => i.label && i.label.length <= 32 && !/logo/i.test(i.label) && !/^(.*logo.*|s[øo]k|search|suche|menu|meny|meny\s*\+?|hjem|home|skip.*|hopp.*)$/i.test(i.label));
  }
  const visLinks = items.filter(i => vis(i.link));
  // majority style = normal link; an outlier = active/current item
  const sig = i => { const s = cs(textEl(i.link)); return [s.color, s.fontWeight, s.backgroundColor, s.textDecorationLine, s.borderBottomWidth, ind(i.link)?.bg].join('|'); };
  const ind = el0 => { for (const el of new Set([el0, textEl(el0)])) { const b = cs(el); if (parseFloat(b.borderBottomWidth) && b.borderBottomStyle !== 'none' && hex(b.borderBottomColor)) return { pseudo: 'border-bottom', bg: hex(b.borderBottomColor), h: b.borderBottomWidth, w: Math.round(el.getBoundingClientRect().width) + 'px', opacity: '1' }; } for (const el of new Set([el0, textEl(el0)])) for (const p of ['::after', '::before']) { const s = getComputedStyle(el, p); if (s.content !== 'none' && s.display !== 'none') { const h = parseFloat(s.height), bg = hex(s.backgroundColor) || (parseFloat(s.borderBottomWidth) ? hex(s.borderBottomColor) : null); if (bg && h > 0 && h <= 8) return { pseudo: p, bg, h: s.height, w: s.width, bottom: s.bottom, opacity: s.opacity, transform: s.transform !== 'none' ? s.transform : undefined }; } } return null; };
  const counts = {}; visLinks.forEach(i => { const k = sig(i); counts[k] = (counts[k] || 0) + 1; });
  const major = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const normal = visLinks.filter(i => sig(i) === major);
  const plain = normal.find(i => !i.children.length) || normal[0] || visLinks[0];
  const drop = visLinks.find(i => i.children.length);
  const active = items.find(i => i.link && (i.link.matches('[aria-current]') || /active|current|selected/i.test(i.link.className + ' ' + i.el.className))) || (normal.length >= 2 ? visLinks.find(i => sig(i) !== major) : null);
  const subOf = li => { const s = li && $$('ul, [class*=dropdown], [class*=submenu], [class*=sub-menu], [class*=mega], [class*=flyout]', li).find(e => e !== li); return s; };
  const searchEl = header && header.querySelector('input[type=search], input[name*=search i], input[placeholder*=s i], [class*=search] input');

  // --- logo ---
  const scoreLogo = (root, needHeader) => {
    const c = $$('img, svg, [class*=logo]', root).filter(e => vis(e) && !(e.tagName.toLowerCase() !== 'svg' && e.closest('svg')) && !(e.tagName.toLowerCase() === 'svg' && e.parentElement.closest('svg')));
    let best = null, bs = -1;
    for (const e of c) {
      const r = e.getBoundingClientRect(); if (r.height < 12 || r.width < 20 || r.width > 500) continue;
      const tag = e.tagName.toLowerCase(), bgUrl = cs(e).backgroundImage.match(/url\(["']?([^"')]+)/);
      if (tag !== 'img' && tag !== 'svg' && !bgUrl) continue;
      const id = (e.className?.baseVal ?? e.className) + ' ' + e.id + ' ' + (e.getAttribute('alt') || '') + ' ' + (e.closest('a')?.className || '') + ' ' + (e.parentElement?.className?.baseVal ?? e.parentElement?.className ?? '');
      let s = /logo|brand/i.test(id + ' ' + (e.getAttribute('src') || '') + ' ' + (e.closest('a')?.getAttribute('aria-label') || '')) ? 4 : 0; const a = e.closest('a');
      if (a) { const hp = a.href.replace(/[#?].*$/, '').replace(/\/$/, ''); if (hp === location.origin || hp === location.href.replace(/[#?].*$/, '').replace(/\/$/, '') || /^\/?(index|home|\w\w(-\w\w)?(\/\w\w)?\/?)?$/.test(a.getAttribute('href') || 'x')) s += 3; }
      if (r.width < 40) s -= 3; if (e.closest('button')) s -= 4; s += Math.min(r.width * r.height / 4000, 1.5);
      if (needHeader) { if (r.top < 160) s += 2; if (r.left < 450) s += 1; }
      if (s > bs) { bs = s; best = { e, tag, bgUrl, r }; }
    }
    if (!best) return null;
    const { e, tag, bgUrl, r } = best, w = Math.round(r.width), h = Math.round(r.height);
    if (tag === 'svg') {
      // logos are often split into icon + wordmark svgs inside one link: combine them
      const link = e.closest('a');
      const parts = link ? $$('svg', link).filter(x => !x.parentElement.closest('svg') && vis(x) && x.getBoundingClientRect().height >= 10) : [];
      const group = parts.length >= 2 && parts.length <= 3 && parts.includes(e) ? parts : [e];
      const lc = {}; group.forEach(p => [p, ...p.querySelectorAll('*')].forEach(x => { const st = cs(x); [st.fill, st.stroke].forEach(c => { const h = c && c !== 'none' && !c.startsWith('url') ? hex(c) : null; if (h) lc[h] = (lc[h] || 0) + 1; }); }));
      const prep = el => {
        const pr = el.getBoundingClientRect(), svg = el.cloneNode(true);
        // bake computed fill/stroke into the copy: site CSS often recolours logo paths
        const os = [...el.querySelectorAll('*')], cl = [...svg.querySelectorAll('*')];
        os.forEach((o, i) => {
          const c = cl[i]; if (!c || !(o instanceof SVGGeometryElement || o.tagName.toLowerCase() === 'text')) return;
          const st = cs(o);
          if (st.fill && !st.fill.startsWith('url')) c.setAttribute('fill', st.fill);
          if (st.stroke && st.stroke !== 'none' && !st.stroke.startsWith('url')) { c.setAttribute('stroke', st.stroke); c.setAttribute('stroke-width', st.strokeWidth); }
          if (st.opacity !== '1') c.setAttribute('opacity', st.opacity);
        });
        svg.querySelectorAll('use').forEach(u => {
          const ref = document.querySelector(u.getAttribute('href') || u.getAttribute('xlink:href'));
          if (ref) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = ref.innerHTML; if (ref.getAttribute('viewBox') && !svg.getAttribute('viewBox')) svg.setAttribute('viewBox', ref.getAttribute('viewBox')); u.replaceWith(g); }
        });
        if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${Math.round(pr.width)} ${Math.round(pr.height)}`);
        svg.removeAttribute('class'); svg.removeAttribute('width'); svg.removeAttribute('height');
        svg.setAttribute('style', `color:${hex(cs(el).color) || '#000'}`);
        // a CSS background behind the svg (e.g. a coloured disc) is part of the logo
        const bgEl = [el, el.parentElement].find(x => x && x !== link && hex(cs(x).backgroundColor) && (x === el || x.querySelectorAll('svg,img').length === 1));
        let back = null;
        if (bgEl) { const br = bgEl.getBoundingClientRect(), rad = cs(bgEl).borderTopLeftRadius; back = { r: br, fill: hex(cs(bgEl).backgroundColor), rx: /%/.test(rad) ? Math.min(br.width, br.height) * parseFloat(rad) / 100 : Math.min(parseFloat(rad) || 0, Math.min(br.width, br.height) / 2) }; lc[back.fill] = (lc[back.fill] || 0) + 20; }
        return { svg, pr, back };
      };
      const ps = group.map(prep);
      if (group.length === 1 && !ps[0].back) {
        const { svg } = ps[0]; svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        return { type: 'svg', markup: svg.outerHTML, w, h, colors: Object.entries(lc).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]) };
      }
      const boxes = ps.flatMap(p => p.back ? [p.pr, p.back.r] : [p.pr]);
      const L = Math.min(...boxes.map(b => b.left)), T = Math.min(...boxes.map(b => b.top));
      const W = Math.round(Math.max(...boxes.map(b => b.right)) - L), H = Math.round(Math.max(...boxes.map(b => b.bottom)) - T);
      const inner = ps.map(({ svg, pr, back }) => {
        const bk = back ? `<rect x="${Math.round(back.r.left - L)}" y="${Math.round(back.r.top - T)}" width="${Math.round(back.r.width)}" height="${Math.round(back.r.height)}" rx="${Math.round(back.rx)}" fill="${back.fill}"/>` : '';
        svg.setAttribute('x', Math.round(pr.left - L)); svg.setAttribute('y', Math.round(pr.top - T)); svg.setAttribute('width', Math.round(pr.width)); svg.setAttribute('height', Math.round(pr.height)); svg.removeAttribute('xmlns');
        return bk + svg.outerHTML;
      }).join('');
      return { type: 'svg', markup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${inner}</svg>`, w: W, h: H, colors: Object.entries(lc).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]), combined: group.length };
    }
    return { type: 'img', src: tag === 'img' ? (e.currentSrc || e.src) : new URL(bgUrl[1], location.href).href, w, h, alt: e.getAttribute('alt') || '' };
  };
  const footer = document.querySelector('footer, [role=contentinfo]');
  const icon = [...$$('link[rel~="icon"], link[rel="apple-touch-icon"]')].map(l => ({ href: l.href, sizes: l.sizes?.value || '' }));

  // --- colour + font tally over visible elements ---
  const tally = {}, fonts = {};
  const add = (c, w, role) => { if (!c) return; const t = (tally[c] ||= { w: 0, n: 0, roles: {} }); t.w += w; t.n++; t.roles[role] = (t.roles[role] || 0) + 1; };
  const all = $$('body *').slice(0, 8000);
  const surf = {}, vw = innerWidth;
  const CHROME = 'header, nav, footer, [role=banner], [role=contentinfo], dialog, [role=dialog], [aria-modal], [class*=cookie], [id*=cookie], [class*=consent], [id*=consent], [class*=cmp], [id*=CybotCookiebot]';
  for (const el of all) {
    if (!vis(el)) continue; const s = cs(el), r = el.getBoundingClientRect();
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (own) { add(hex(s.color), Math.min(own.length, 200) / 20, 'text'); const f = fam(s.fontFamily); fonts[f] = (fonts[f] || 0) + own.length; }
    const bg = hex(s.backgroundColor); if (bg) add(bg, Math.min(r.width * r.height, 1440 * 900) / 20000, 'bg');
    // surfaces: blocks with their own background (sections/bands, cards/panels/jumbotrons)
    const grad = /gradient/.test(s.backgroundImage) ? s.backgroundImage.slice(0, 160) : null;
    if ((bg || grad) && r.width >= 160 && r.height >= 60 && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA|IMG|SVG|VIDEO|LABEL|LI|TD|TH|TR)$/i.test(el.tagName) && !el.closest(CHROME)) {
      const pbg = el.parentElement ? effBg(el.parentElement) : '#FFFFFF', bw = parseFloat(s.borderTopWidth) && s.borderTopStyle !== 'none';
      if (bg !== pbg || grad || bw) {
        const kind = r.width >= vw * 0.9 ? 'band' : 'card', hd = [...el.querySelectorAll('h1,h2,h3,h4')].find(vis), te = textEl(el);
        const border = bw ? `${s.borderTopWidth} ${s.borderTopStyle} ${hex(s.borderTopColor)}` : null;
        const k = [kind, bg || pbg, grad ? 'g' : '', border || ''].join('|');
        const o = (surf[k] ||= { kind, bg: bg || pbg, gradient: grad, border, radius: s.borderRadius !== '0px' ? s.borderRadius : null, shadow: s.boxShadow !== 'none' ? s.boxShadow.slice(0, 60) : null, pad: s.padding, n: 0, area: 0, y: Math.round(r.top + scrollY) });
        o.n++; o.area += r.width * r.height;
        if (!o.fg && te !== el && te.textContent.trim()) o.fg = hex(cs(te).color);
        if (!o.heading && hd) { o.heading = hex(cs(hd).color); o.sample = txt(hd); }
      }
    }
    if (parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth)) add(hex(parseFloat(s.borderTopWidth) ? s.borderTopColor : s.borderBottomColor), 1, 'border');
    if (el instanceof SVGElement && s.fill && s.fill !== 'none') add(hex(s.fill), 1, 'icon');
  }
  const sv = Object.values(surf).map(o => ({ ...o, area: Math.round(o.area / 1000) }));
  const surfaces = { bands: sv.filter(o => o.kind === 'band').sort((a, b) => b.area - a.area).slice(0, 8), cards: sv.filter(o => o.kind === 'card').sort((a, b) => b.n * 50 + b.area / 50 - (a.n * 50 + a.area / 50)).slice(0, 8) };
  const colors = Object.entries(tally).sort((a, b) => b[1].w - a[1].w).slice(0, 28).map(([hex, t]) => ({ hex, w: Math.round(t.w), n: t.n, roles: Object.keys(t.roles).join(',') }));

  // --- stylesheets: :root vars, @font-face, blocked sheets ---
  const vars = {}, faces = [], blocked = []; const rootCs = cs(document.documentElement);
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch { if (sh.href) blocked.push(sh.href); continue; }
    const walk = rs => { for (const r of rs) {
      if (r.cssRules && !r.selectorText) walk(r.cssRules);
      if (r.type === 5) faces.push({ family: r.style.fontFamily.replace(/["']/g, ''), weight: r.style.fontWeight, style: r.style.fontStyle });
      if (r.selectorText && /^(:root|html|body)\b/.test(r.selectorText)) for (const p of r.style) if (p.startsWith('--') && Object.keys(vars).length < 80) {
        const v = rootCs.getPropertyValue(p).trim() || r.style.getPropertyValue(p).trim();
        if (CSS.supports('color', v) && !/^(inherit|initial|currentcolor)$/i.test(v)) vars[p] = hex(v) || v; else if (/font|radius|family/i.test(p)) vars[p] = v.slice(0, 80);
      }
    } };
    walk(rules);
  }
  const loaded = document.fonts ? [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family.replace(/["']/g, '')} ${f.weight} ${f.style}`) : [];

  // --- samples ---
  const first = sel => $$(sel).find(vis);
  const inChrome = el => el.closest('header, nav, footer, [role=banner], [role=contentinfo]');
  const btns = $$('button, a[class*=btn], a[class*=button], a[class*=Button], [role=button], input[type=submit]').filter(e => vis(e) && !items.some(i => i.link === e)).slice(0, 40).map(pick);
  const linkC = {}; $$('main a, article a, p a, section a').filter(a => vis(a) && !inChrome(a)).slice(0, 60).forEach(a => { const c = hex(cs(a).color); linkC[c] = (linkC[c] || 0) + 1; });
  const cards = $$('[class*=card], [class*=panel], [class*=tile], [class*=teaser]').filter(e => vis(e) && e.getBoundingClientRect().width < 900).slice(0, 4).map(pick);

  const hoverTargets = [];
  const target = (key, el) => { if (!el || !vis(el)) return; const r = el.getBoundingClientRect(); hoverTargets.push({ key, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }); };
  target('navLink', plain?.link); target('navDropdown', drop?.link);
  const primaryBtn = $$('button, a[class*=btn], a[class*=button], [role=button]').find(e => vis(e) && hex(cs(e).backgroundColor) && e.getBoundingClientRect().top < 2000 && !items.some(i => i.link === e));
  target('button', primaryBtn);
  window.__dsx = {
    after(key) {
      const el = key === 'navLink' ? plain?.link : key === 'navDropdown' ? drop?.link : primaryBtn; if (!el) return null;
      const out = { self: { ...pick(el), indicator: ind(el) }, li: el.parentElement && el.parentElement !== el ? pick(el.closest('li') || el.parentElement) : null };
      if (key === 'navDropdown') { const s = subOf(drop.el); if (s && vis(s)) { out.dropdown = pick(s); const a = s.querySelector('a'); out.dropdownLink = a && pick(a); } }
      return out;
    },
  };

  return {
    url: location.href, title: document.title, lang: document.documentElement.lang,
    meta: { themeColor: document.querySelector('meta[name=theme-color]')?.content, siteName: document.querySelector('meta[property="og:site_name"]')?.content, description: document.querySelector('meta[name=description]')?.content?.slice(0, 200) },
    body: pick(document.body), h1: pick(first('h1')), h2: pick(first('h2')), h3: pick(first('h3')), p: pick(first('main p, article p, p')),
    header: header && { ...pick(header), sticky: /sticky|fixed/.test(cs(header).position) },
    nav: {
      vertical: !!sideNav && $$('a', sideNav).filter(vis).length >= 5, hamburgerOnly: !visLinks.length, link: plain && { ...pick(plain.link), indicator: ind(plain.link) }, li: plain && pick(plain.el), active: active && { ...pick(active.link), indicator: ind(active.link) },
      dropdownHidden: drop ? pick(subOf(drop.el)) : null, gap: navRoot && cs(navRoot.querySelector('ul') || navRoot).gap,
      search: searchEl ? pick(searchEl) : null,
      items: items.map(i => ({ label: i.label, children: i.children })),
    },
    buttons: btns, links: Object.entries(linkC).sort((a, b) => b[1] - a[1]).slice(0, 4),
    input: pick(first('main input[type=text], main input[type=email], form input:not([type=hidden]):not([type=checkbox]):not([type=radio])')),
    cards, footer: footer && pick(footer), footerLink: footer && pick($$('a', footer).find(vis)),
    logo: header ? scoreLogo(header, true) || scoreLogo(document, true) : scoreLogo(document, true),
    logoFooter: footer ? scoreLogo(footer, false) : null, icons: icon,
    colors, surfaces, fonts: Object.entries(fonts).sort((a, b) => b[1] - a[1]).slice(0, 6), faces: faces.slice(0, 30), loadedFonts: [...new Set(loaded)].slice(0, 30),
    googleLinks: $$('link[href*="fonts.googleapis"]').map(l => l.href), typekit: !!document.querySelector('link[href*="typekit"], script[src*="typekit"]'),
    vars, blocked: blocked.slice(0, 8), hoverTargets,
  };
}
