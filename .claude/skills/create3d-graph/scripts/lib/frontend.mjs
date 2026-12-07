// Frontend pages and the HTTP calls they make (directly or through hooks/services/components).
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, extname } from 'node:path';
import { matchBracket, lineAt, parseImports, resolveImport } from './source.mjs';
import { callsIn, tagsIn, normalizeName } from './code.mjs';
import { normPath, joinPath, fileRoute } from './backend.mjs';

const PAGE_DIRS = /(^|\/)(pages|views|screens|routes|containers|features)\//i;

// ------------------------------------------------------------------ pages
export function findPages(files, ctx) {
  const pages = [];
  const add = (p) => { if (!pages.some((q) => q.path === p.path && q.file === p.file)) pages.push(p); };
  const byPath = new Map(files.map((f) => [f.path, f]));
  const fe = files.filter((f) => f.side === 'frontend');

  // 1. file-based routing
  for (const f of fe) {
    let m;
    const pkg = ctx.pkgOf(f);
    if ((m = /(?:^|\/)app\/(.*?)\/?page\.(tsx|jsx|js|ts|mdx)$/.exec(f.rel)) && pkg.deps.has('next')) add({ path: fileRoute(m[1]), file: f, framework: 'nextjs' });
    else if ((m = /(?:^|\/)pages\/(.*)\.(tsx|jsx|js|ts)$/.exec(f.rel)) && pkg.deps.has('next') && !/(^|\/)(_app|_document|_error|api\/)/.test(m[1])) add({ path: fileRoute(m[1].replace(/(^|\/)index$/, '')), file: f, framework: 'nextjs' });
    else if ((m = /(?:^|\/)pages\/(.*)\.vue$/.exec(f.rel)) && pkg.deps.has('nuxt')) add({ path: fileRoute(m[1].replace(/(^|\/)index$/, '')), file: f, framework: 'nuxt' });
    else if ((m = /(?:^|\/)src\/routes\/(.*?)\/?\+page\.svelte$/.exec(f.rel))) add({ path: fileRoute(m[1]), file: f, framework: 'sveltekit' });
    else if ((m = /(?:^|\/)app\/routes\/([^/]+?)(?:\/route)?\.(tsx|jsx)$/.exec(f.rel)) && [...pkg.deps].some((d) => d.startsWith('@remix-run') || d === '@react-router/dev')) {
      add({ path: fileRoute(m[1].replace(/^_index$/, '').replace(/\._index$/, '').split('.').filter((s) => !s.startsWith('_')).join('/')), file: f, framework: 'remix' });
    }
  }
  // SvelteKit: +page.ts / +page.server.ts load functions belong to the page
  for (const p of pages.filter((q) => q.framework === 'sveltekit')) {
    p.extraFiles = ['+page.ts', '+page.js', '+page.server.ts', '+page.server.js', '+layout.ts'].map((n) => byPath.get(join(dirname(p.file.path), n))).filter(Boolean);
  }

  // 2. router configuration objects / JSX <Route>
  const pathOnly = [];
  for (const f of fe) {
    const t = f.masked;
    const isRouterFile = /react-router|vue-router|@angular\/router|@tanstack\/react-router|@solidjs\/router|svelte-spa-router|Routes\b|RouteObject|createBrowserRouter|createRouter|provideRouter|RouterModule/.test(f.text);
    if (!isRouterFile && !/\bpath\s*:\s*["'`]\//.test(f.text)) continue;
    const imports = parseImports(f);
    const identFile = (id) => {
      if (!id) return null;
      const imp = imports.find((i) => i.names.includes(id));
      if (imp) return byPath.get(resolveImport(f.path, imp.spec, ctx.aliases, ctx.known)) ?? null;
      if (new RegExp(`(?:function|class|const|let)\\s+${id}\\b`).test(t)) return f;
      return null;
    };
    const specFile = (spec) => byPath.get(resolveImport(f.path, spec, ctx.aliases, ctx.known)) ?? null;
    const objects = [];
    for (const m of t.matchAll(/(?:\bpath\s*:\s*["'`]|\bindex\s*:\s*true\b)/g)) {
      const open = enclosingBrace(t, m.index); if (open < 0) continue;
      const close = matchBracket(t, open); if (close < 0) continue;
      if (objects.some((o) => o.open === open)) continue;
      const top = topLevel(t.slice(open, close + 1));
      const orig = f.text.slice(open, close + 1);
      const pathStr = /\bpath\s*:\s*["'`]/.exec(top) ? f.strings.find((s) => s.start >= open + /\bpath\s*:\s*["'`]/.exec(top).index && s.start < close)?.value : null;
      const isIndex = /\bindex\s*:\s*true/.test(top);
      if (pathStr == null && !isIndex) continue;
      if (pathStr != null && /^\/?\*{1,2}$/.test(pathStr.trim())) continue; // catch-all / 404 routes
      if (/\bchildren\s*:|\bloadChildren\s*:/.test(top) && !isIndex) { objects.push({ open, close, path: pathStr ?? '', isIndex, comp: 'layout', compFile: null, props: {}, f, layout: true }); continue; }
      if (/\bredirectTo\s*:|\bredirect\s*:/.test(top) && !/component|element/i.test(top)) continue;
      let comp = null, compFile = null;
      let cm;
      if ((cm = /\belement\s*:\s*<\s*([A-Z][\w.]*)/.exec(top))) { comp = cm[1]; compFile = identFile(cm[1]); }
      else if ((cm = /\b(?:Component|component)\s*:\s*([A-Z][\w$]*)\b/.exec(top))) { comp = cm[1]; compFile = identFile(cm[1]); }
      else if ((cm = /\b(?:loadComponent|component|lazy|loadChildren)\s*:\s*(?:async\s*)?\(\s*\)\s*=>\s*import\(\s*["'`]([^"'`]+)["'`]\s*\)(?:\s*\.then\(\s*\(?\s*\w+\s*\)?\s*=>\s*\w+\.(\w+)\))?/.exec(orig))) { compFile = specFile(cm[1]); comp = cm[2] ?? null; }
      const props = {};
      for (const pm of orig.matchAll(/\b(key|name|id|title|label)\s*:\s*["'`]([^"'`]+)["'`]/g)) props[pm[1]] = pm[2];
      objects.push({ open, close, path: pathStr ?? '', isIndex, comp, compFile, props, f });
    }
    for (const o of objects) {
      const parents = objects.filter((p) => p !== o && p.open < o.open && p.close > o.close).sort((a, b) => a.open - b.open);
      const full = (o.path.startsWith('/') ? [o.path] : [...parents.map((p) => p.path), o.path]).filter((x) => x !== undefined);
      const path = joinPath(...(o.path.startsWith('/') ? [o.path] : full));
      if (o.layout) continue;
      if (o.compFile) add({ path, file: o.compFile, component: o.comp, framework: 'router-config', routeFile: f.rel });
      else if (!o.comp && !objects.some((c) => c !== o && c.open > o.open && c.close < o.close)) pathOnly.push({ path, props: o.props, routeFile: f });
    }
    // JSX <Route path="..." element={<X />} />
    const stack = [];
    for (const m of f.text.matchAll(/<(\/?)Route\b([^>]*?)(\/?)>/g)) {
      if (m[1]) { stack.pop(); continue; }
      const p = /\bpath\s*=\s*(?:\{\s*)?["'`]([^"'`]*)["'`]/.exec(m[2])?.[1] ?? (/\bindex\b/.test(m[2]) ? '' : null);
      const comp = /\belement\s*=\s*\{\s*<\s*([A-Z][\w.]*)/.exec(m[2])?.[1] ?? /\bcomponent\s*=\s*\{\s*([A-Z][\w$]*)/.exec(m[2])?.[1] ?? null;
      const path = p != null ? (p.startsWith('/') ? joinPath(p) : joinPath(...stack, p)) : null;
      if (path != null && comp) { const cf = identFile(comp); if (cf) add({ path, file: cf, component: comp, framework: 'react-router-jsx', routeFile: f.rel }); }
      if (!m[3]) stack.push(p ?? '');
    }
  }
  // 3. path-only route entries (navigation lists): match to page components by name
  const candidates = fe.filter((f) => PAGE_DIRS.test(f.rel) || /(Page|View|Screen|\.component)\.(tsx|jsx|ts|js|vue|svelte)$/.test(f.rel));
  const keyOf = (f) => [normalizeName(basename(f.rel).replace(extname(f.rel), '').replace(/(Page|View|Screen|\.component|\.page)$/i, '')), normalizeName(basename(dirname(f.rel)))];
  for (const po of pathOnly) {
    if (pages.some((p) => p.path === po.path)) continue;
    const keys = [po.path.split('/').filter(Boolean).pop() ?? 'home', ...Object.values(po.props)].map(normalizeName).filter(Boolean);
    const hit = candidates.find((c) => keyOf(c)[0] && keys.includes(keyOf(c)[0]) && /(Page|View|Screen|component)\b|^[A-Z]/.test(basename(c.rel)))
      ?? candidates.find((c) => keys.includes(keyOf(c)[1]) && /(Page|View|Screen)\.(tsx|jsx|vue|svelte|ts|js)$|\.(vue|svelte)$/.test(c.rel));
    if (hit && !pages.some((p) => p.file === hit && p.path === po.path)) add({ path: po.path, file: hit, framework: 'navigation', routeFile: po.routeFile.rel, matchedBy: 'name' });
  }
  // 4. fallback: files in pages/views/screens folders
  if (!pages.length) {
    for (const f of candidates.filter((c) => /(^|\/)(pages|views|screens)\//i.test(c.rel) && /\.(tsx|jsx|vue|svelte)$/.test(c.rel))) {
      const m = /(?:^|\/)(?:pages|views|screens)\/(.*)\.(tsx|jsx|vue|svelte)$/i.exec(f.rel);
      add({ path: fileRoute(m[1].replace(/(^|\/)(index|Index)$/, '').replace(/(Page|View|Screen)$/, '').toLowerCase()), file: f, framework: 'folder' });
    }
  }
  return pages;
}

function enclosingBrace(t, pos) {
  let depth = 0;
  for (let k = pos; k >= 0; k--) {
    const c = t[k];
    if (c === '}' || c === ')' || c === ']') depth++;
    else if (c === '{' || c === '(' || c === '[') { if (depth === 0) return c === '{' ? k : -1; depth--; }
  }
  return -1;
}
function topLevel(objText) {
  let out = '', depth = 0;
  for (const c of objText) {
    if ('{[('.includes(c)) { depth++; out += depth <= 1 ? c : ' '; continue; }
    if ('}])'.includes(c)) { out += depth <= 1 ? c : ' '; depth--; continue; }
    out += depth <= 1 ? c : (c === '\n' ? '\n' : ' ');
  }
  // keep "element: <X" and "() => import(...)" visible: they are depth 1 tokens followed by deeper parts
  return out;
}

// ------------------------------------------------------------------ HTTP client calls
const HTTP_RECV = /^(axios|http|https|api|client|apiClient|httpClient|request|instance|\$http|\$axios|ky|ofetch|fetcher|backend|server|rest|service|svc|this|_http|http2|httpService|apiService|axiosInstance|\w*(?:Api|API|Client|Http|Service|Axios|Request))$/;

/** Static analysis of the frontend: RTK Query endpoints and fetch wrappers. */
export function analyzeClients(feFiles, index) {
  const rtk = new Map(); // hook/fn name -> { verb, url, base }
  for (const f of feFiles) {
    if (!/createApi\s*\(/.test(f.masked)) continue;
    const t = f.masked;
    const baseM = /fetchBaseQuery\(\s*\{[^}]*?baseUrl\s*:\s*["'`]/.exec(t);
    const base = baseM ? f.strings.find((s) => s.start >= baseM.index + baseM[0].length - 1)?.value ?? '' : '';
    for (const m of t.matchAll(/(?<![\w$.])([\w$]+)\s*:\s*(\w+)\s*\.\s*(query|mutation|infiniteQuery)\b/g)) {
      const open = t.indexOf('(', m.index + m[0].length);
      const close = open > 0 ? matchBracket(t, open) : -1; if (close < 0) continue;
      const body = t.slice(open, close);
      const strs = f.strings.filter((s) => s.start > open && s.start < close);
      const urlKey = /\burl\s*:\s*["'`]/.exec(body) ?? /\bquery\s*:\s*\([^)]*\)\s*=>\s*["'`]/.exec(body) ?? /\bquery\s*:\s*\w+\s*=>\s*["'`]/.exec(body);
      const url = urlKey ? strs.find((s) => s.start >= open + urlKey.index + urlKey[0].length - 1)?.value : null;
      if (!url) continue;
      const mk = /\bmethod\s*:\s*["'`]/.exec(body);
      const verb = mk ? strs.find((s) => s.start >= open + mk.index + mk[0].length - 1)?.value : 'GET';
      const name = m[1];
      const cap = name[0].toUpperCase() + name.slice(1);
      const call = { verb: (verb ?? 'GET').toUpperCase(), url: joinUrl(base, url), file: f, line: lineAt(f, m.index), via: `RTK ${name}` };
      for (const hook of m[3] === 'mutation' ? [`use${cap}Mutation`] : [`use${cap}Query`, `useLazy${cap}Query`, `use${cap}InfiniteQuery`]) rtk.set(hook, call);
      rtk.set(name, call);
    }
  }
  // wrappers: functions whose own parameter flows into a fetch/axios URL (callers pass the path: apiClient('/customers'))
  const wrappers = new Map();
  for (const fn of index.fns.filter((x) => x.side === 'frontend')) {
    const sig = fn.file.text.slice(fn.start, fn.bodyStart);
    const pm = /\(([^)]*)\)/.exec(sig.replace(/<[^<>]*>/g, ''));
    const params = pm ? [...pm[1].matchAll(/(?:^|,)\s*(?:\.\.\.)?([A-Za-z_$][\w$]*)/g)].map((x) => x[1]) : [];
    if (!params.length) continue;
    const body = fn.file.text.slice(fn.bodyStart, fn.bodyEnd);
    const fetchNames = ['fetch', '\\$fetch', 'ofetch', 'ky', 'axios(?:\\s*\\.\\s*(?:request|get|post|put|patch|delete))?', '(?:this\\.)?(?:http|client|instance|api|axiosInstance)\\s*\\.\\s*(?:request|get|post|put|patch|delete)', ...params.map((p) => p.replace(/\$/g, '\\$'))];
    const re = new RegExp(`(?<![\\w$.])(?:${fetchNames.join('|')})\\s*(?:<[^<>()]*>)?\\s*\\(\\s*([^,)]*)`, 'g');
    for (const m of body.matchAll(re)) {
      const urlArg = m[1];
      const idx = params.findIndex((p) => !/^(this|options|opts|init|config|body|data|params|headers)$/.test(p) && new RegExp(`(?<![\\w$.])${p.replace(/\$/g, '\\$')}(?![\\w$])`).test(urlArg));
      if (idx >= 0 && idx <= 2) {
        wrappers.set(fn.name, { verb: /^(get|post|put|patch|delete)/i.exec(fn.name)?.[1]?.toUpperCase() ?? null, argIndex: idx });
        break;
      }
    }
  }
  return { rtk, wrappers };
}

const joinUrl = (base, url) => (/^https?:|^\//.test(url) && !base ? url : base ? `${base.replace(/\/$/, '')}/${url.replace(/^\//, '')}` : url);

/** HTTP calls in file range [a, b): [{ verb, url, line, via }] */
export function httpCallsIn(file, a, b, clients) {
  const out = [];
  const t = file.masked;
  const seg = t.slice(a, b);
  // string constants / class fields in this file: const BASE = '/api/x'; private readonly url = `${env.api}/x`;
  if (!file.urlConsts) {
    file.urlConsts = new Map();
    for (const m of t.matchAll(/(?:\b(?:const|let|var|readonly|private|public|protected|static)\s+)([\w$]+)\s*(?::\s*[\w$<>[\]|]+\s*)?=\s*(?=["'`])/g)) {
      const s = file.strings.find((x) => x.start >= m.index + m[0].length && x.start <= m.index + m[0].length + 1);
      if (s && !file.urlConsts.has(m[1])) file.urlConsts.set(m[1], s.value);
    }
  }
  const expand = (url) => url.replace(/\$\{\s*(?:this\s*\.\s*)?([\w$]+)\s*\}/g, (all, n) => file.urlConsts.get(n) ?? all);
  const firstString = (pos) => {
    // first argument: a string literal right after "(" (optionally after whitespace / generic args), or a known constant / this.field
    const s = file.strings.find((x) => x.start > pos && x.start <= pos + 6 && /^\s*["'`]?$/.test(file.text.slice(pos + 1, x.start).replace(/["'`]$/, '')));
    if (!s) {
      const id = /^\s*(?:this\s*\.\s*)?([\w$]+)\s*(\+)?/.exec(t.slice(pos + 1, pos + 120));
      const v = id && file.urlConsts.get(id[1]);
      return v ? expand(v) + (id[2] ? '${x}' : '') : null;
    }
    let url = expand(s.value);
    const after = t.slice(s.end + 1, s.end + 40);
    if (/^\s*\+\s*[\w$.([\]]/.test(after)) url += '${x}';
    return url;
  };
  const nthArgString = (pos, n) => {
    const close = matchBracket(t, pos); if (close < 0) return null;
    let depth = 0, k = pos + 1, argStart = pos + 1, i = 0;
    for (; k < close; k++) {
      const c = t[k];
      if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
      else if (c === ',' && depth === 0) { if (i === n) break; i++; argStart = k + 1; }
    }
    if (i !== n) return null;
    const s = file.strings.find((x) => x.start > argStart && x.start < k && /^\s*["'`]?$/.test(file.text.slice(argStart, x.start).replace(/["'`]$/, '')));
    if (!s) return null;
    return /^\s*\+\s*[\w$.([\]]/.test(t.slice(s.end + 1, s.end + 40)) ? s.value + '${x}' : s.value;
  };
  const optVerb = (pos) => {
    const close = matchBracket(t, pos); const args = close > 0 ? file.text.slice(pos, close) : '';
    return /\bmethod\s*:\s*["'`](\w+)["'`]/i.exec(args)?.[1]?.toUpperCase() ?? null;
  };
  for (const m of seg.matchAll(/(?<![\w$.])(fetch|\$fetch|ofetch|useFetch|useLazyFetch|useAsyncData|ky|axios|got|superagent|request)\s*(?:<[^>()]*>)?\s*\(/g)) {
    const pos = a + m.index + m[0].length - 1;
    const url = firstString(pos); if (!url || !isApiUrl(url)) continue;
    out.push({ verb: optVerb(pos) ?? 'GET', url, line: lineAt(file, pos), via: m[1] });
  }
  for (const m of seg.matchAll(/((?:[\w$]+\s*\.\s*)*)([\w$]+)\s*\.\s*(get|post|put|patch|delete|head|request|options)\s*(?:<(?:[^<>()]|<[^<>()]*>)*>)?\s*\(/gi)) {
    if (!HTTP_RECV.test(m[2]) && !/^(axios|ky|ofetch|http|api)$/i.test(m[2])) continue;
    const pos = a + m.index + m[0].length - 1;
    const url = firstString(pos); if (!url || !isApiUrl(url)) continue;
    out.push({ verb: m[3].toLowerCase() === 'request' ? optVerb(pos) ?? 'GET' : m[3].toUpperCase(), url, line: lineAt(file, pos), via: `${m[2]}.${m[3]}` });
  }
  for (const [name, w] of clients.wrappers) {
    for (const m of seg.matchAll(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}\\s*(?:<[^<>()]*>)?\\s*\\(`, 'g'))) {
      const pos = a + m.index + m[0].length - 1;
      const url = w.argIndex ? nthArgString(pos, w.argIndex) : firstString(pos); if (!url || !isApiUrl(url)) continue;
      out.push({ verb: optVerb(pos) ?? w.verb ?? 'GET', url, line: lineAt(file, pos), via: name });
    }
  }
  return out;
}
const isApiUrl = (u) => /[A-Za-z]/.test(u.replace(/\$\{[^}]*\}/g, '').replace(/^https?:\/\/[^/]*/, '')) && /^(\/|https?:\/\/|\$\{)/.test(u.trim()) && !/\.(png|jpe?g|svg|gif|css|js|json|ico|woff2?|ttf|html?)(\?|$)/i.test(u) && !/^\/(assets|static|images|img|fonts|locales|i18n)\//i.test(u);

/** Normalised client path; a leading ${base} means "unknown prefix". */
export function clientPath(url) {
  let u = url.trim().replace(/^https?:\/\/[^/]+/i, '');
  let unknownPrefix = false;
  if (/^\$\{[^}]*\}/.test(u)) { unknownPrefix = true; u = u.replace(/^(\$\{[^}]*\})+/, ''); }
  return { path: normPath(u), unknownPrefix };
}

/** Matches a client call to backend endpoints. */
export function matchEndpoint(call, endpoints) {
  const { path } = clientPath(call.url);
  const segs = path.split('/').filter(Boolean);
  if (!segs.length) return [];
  const verbOk = (e) => e.verb === call.verb || e.verb === 'ANY';
  const eq = (a, b) => a === b || a === '{}' || b === '{}';
  const exact = endpoints.filter((e) => verbOk(e) && e.segs.length === segs.length && e.segs.every((s, i) => eq(s, segs[i])));
  if (exact.length) return pickBest(exact, segs);
  const suffix = endpoints.filter((e) => verbOk(e) && e.segs.length > segs.length && segs.every((s, i) => eq(e.segs[e.segs.length - segs.length + i], s)));
  if (suffix.length) { const min = Math.min(...suffix.map((e) => e.segs.length)); return pickBest(suffix.filter((e) => e.segs.length === min), segs); }
  // client has a prefix the server mounts differently (e.g. /api/v1 vs /api): match on the tail
  const tail = endpoints.filter((e) => verbOk(e) && e.segs.length < segs.length && e.segs.length >= 1 && e.segs.every((s, i) => s === segs[segs.length - e.segs.length + i]) && e.segs.filter((s) => s !== '{}').length >= 2);
  if (tail.length) { const max = Math.max(...tail.map((e) => e.segs.length)); return pickBest(tail.filter((e) => e.segs.length === max), segs); }
  return [];
}
function pickBest(list, segs) {
  // prefer literal segment matches over {} wildcards
  const score = (e) => e.segs.slice(-segs.length).reduce((n, s, i) => n + (s === segs[i] ? 2 : 1), 0) + (e.verb === 'ANY' ? 0 : 1);
  const best = Math.max(...list.map(score));
  return list.filter((e) => score(e) === best);
}

// ------------------------------------------------------------------ page code: owned files and reachable client calls
export function pageOwnedFiles(page, ctx) {
  const owned = new Set([page.file.path, ...(page.extraFiles ?? []).map((f) => f.path)]);
  const queue = [...owned];
  while (queue.length) {
    const cur = queue.shift();
    for (const dep of ctx.importsOf(cur)) {
      if (owned.has(dep) || ctx.isPageFile(dep)) continue;
      const importers = ctx.importersOf(dep);
      if ([...importers].every((i) => owned.has(i))) { owned.add(dep); queue.push(dep); }
    }
  }
  // Angular: component template
  if (page.file.lang === 'ts') {
    const tu = /templateUrl\s*:\s*["'`]([^"'`]+)["'`]/.exec(page.file.text);
    if (tu) page.template = join(dirname(page.file.path), tu[1]);
  }
  return [...owned].map((p) => ctx.fileByPath.get(p)).filter(Boolean);
}

export function angularSelectors(feFiles) {
  const map = new Map();
  for (const f of feFiles) for (const m of f.text.matchAll(/@Component\(\s*\{[\s\S]*?selector\s*:\s*["'`]([\w-]+)["'`][\s\S]*?\}\s*\)\s*export\s+class\s+(\w+)/g)) map.set(m[1], m[2]);
  return map;
}

export function templateTags(page, selectors) {
  const out = [];
  let html = '';
  if (page.template && existsSync(page.template)) html = readFileSync(page.template, 'utf8');
  else { const inline = /template\s*:\s*`([\s\S]*?)`/.exec(page.file.text); if (inline) html = inline[1]; }
  for (const m of html.matchAll(/<([a-z][\w]*-[\w-]+)/g)) if (selectors.has(m[1])) out.push({ recv: null, chain: [], name: selectors.get(m[1]), tag: true, angular: true });
  for (const m of html.matchAll(/\(\w+\)\s*=\s*"([\w$]+)\(/g)) out.push({ recv: 'this', chain: ['this'], name: m[1] });
  return out;
}

export { callsIn, tagsIn };
