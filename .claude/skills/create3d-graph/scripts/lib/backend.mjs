// HTTP endpoint detection across common backend frameworks. Each endpoint: { verb, path, file, line, framework, auth?, handler }
// handler is either { fn } (a function in the CodeIndex), { range: [a, b] } (inline lambda body), or null when unresolved.
import { basename, dirname } from 'node:path';
import { matchBracket, lineAt, stringsIn, resolveImport, parseImports } from './source.mjs';

export function normPath(p) {
  if (p == null) return null;
  let s = String(p).trim().replace(/^https?:\/\/[^/]+/i, '').replace(/^~\//, '/').split('?')[0].split('#')[0];
  s = '/' + s.split('/').filter(Boolean).map((seg) => (/[{}:<>\[\]$*]/.test(seg) ? '{}' : seg)).join('/');
  return s.toLowerCase();
}
export function joinPath(...parts) {
  const segs = parts.filter((x) => x != null && x !== '').flatMap((x) => String(x).split('/')).filter(Boolean);
  return '/' + segs.join('/');
}
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
const camel = (s) => s.replace(/(^|_|-)(\w)/g, (_, __, c) => c.toUpperCase());
const singular = (s) => s.replace(/ies$/, 'y').replace(/s$/, '');

export function findEndpoints(files, index, ctx) {
  const eps = [];
  const add = (e) => { e.verb = e.verb.toUpperCase(); e.path = joinPath(e.path); eps.push(e); };
  const fnsOf = (file) => index.fns.filter((f) => f.file === file);
  const enclosingFn = (file, pos) => fnsOf(file).filter((f) => f.bodyStart <= pos && f.bodyEnd >= pos).sort((a, b) => b.bodyStart - a.bodyStart)[0] ?? null;
  const strAt = (file, pos, max = 200) => file.strings.find((s) => s.start >= pos && s.start <= pos + max);
  const pseudoCaller = (file, pos) => enclosingFn(file, pos) ?? { file, owner: null, side: 'backend', role: 1, bodyStart: 0, bodyEnd: file.text.length, start: 0, recvVar: null };

  /** Resolves a handler expression (arguments text range) to a function or an inline body. */
  const handlerFrom = (file, a, b) => {
    const m = file.masked.slice(a, b);
    const orig = file.text.slice(a, b);
    // inline lambdas / closures: the last top-level function literal
    const inl = [...m.matchAll(/(=>\s*\{|\bfunction\b[^{(]*\([^)]*\)\s*\{|\bfunc\s*\([^)]*\)[^{]*\{|\bfn\s*\([^)]*\)[^{]*\{|=>\s*(?=[^\s{]))/g)].pop();
    // references (prefer explicit controller@method forms)
    const laravel = /\[\s*([\w\\]+)::class\s*,\s*['"](\w+)['"]\s*\]/.exec(orig) ?? /['"]([\w\\]+)@(\w+)['"]/.exec(orig);
    if (laravel) {
      const fn = index.fns.find((f) => f.owner === laravel[1].split('\\').pop() && f.name === laravel[2]);
      return fn ? { fn } : null;
    }
    const rails = /(?:to:|=>)\s*['"]([\w/]+)#(\w+)['"]/.exec(orig);
    if (rails) {
      const owner = camel(rails[1].split('/').pop()) + 'Controller';
      const fn = index.fns.find((f) => f.owner === owner && f.name === rails[2]);
      return fn ? { fn } : null;
    }
    if (inl) {
      const start = a + inl.index + inl[0].length - (inl[0].endsWith('{') ? 1 : 0);
      if (file.masked[start] === '{') { const e = matchBracket(file.masked, start); if (e > 0 && e <= b + 1) return { range: [start, e + 1] }; }
      return { range: [start, b] };
    }
    const caller = pseudoCaller(file, a);
    const refs = [...m.matchAll(/(?<![\w$.])((?:[\w$]+\s*(?:\.|::|->)\s*)*)([\w$]+)(?!\s*[\w$(])/g)].reverse();
    for (const r of refs) {
      const chain = r[1].split(/\.|::|->/).map((x) => x.trim()).filter(Boolean);
      const name = r[2];
      if (/^(req|res|next|ctx|c|w|r|true|false|null|nil|None|this|self|app|router)$/.test(name)) continue;
      const found = index.resolve({ recv: chain.length ? chain[chain.length - 1] : null, name }, caller);
      if (found.length) return { fn: found[0] };
      const any = index.byName.get(name)?.filter((f) => f.side === 'backend') ?? [];
      if (any.length === 1) return { fn: any[0] };
    }
    return null;
  };
  const argsRange = (file, parenIdx) => { const e = matchBracket(file.masked, parenIdx); return e > 0 ? [parenIdx + 1, e] : [parenIdx + 1, Math.min(file.text.length, parenIdx + 400)]; };

  for (const file of files) {
    const t = file.masked, x = file.text, L = (i) => lineAt(file, i);
    const fns = fnsOf(file);

    // ---------------- attribute / annotation / decorator based (ASP.NET, Spring, JAX-RS, NestJS, Micronaut, Symfony)
    if (['cs', 'java', 'kt', 'ts', 'js', 'php', 'scala'].includes(file.lang)) {
      for (const o of file.owners ?? []) {
        const head = x.slice(Math.max(0, o.start - 1200), o.start);
        const lastClassEnd = Math.max(head.lastIndexOf('}'), head.lastIndexOf(';'));
        const classAttrs = head.slice(lastClassEnd + 1);
        let prefix = null, framework = null;
        let m;
        if ((m = /\[(?:Route|RoutePrefix)\(\s*"([^"]*)"/.exec(classAttrs))) { prefix = m[1].replace(/\[controller\]/gi, o.name.replace(/Controller$/, '')); framework = 'aspnet'; }
        else if (/\[ApiController\]/.test(classAttrs)) { prefix = ''; framework = 'aspnet'; }
        else if ((m = /@RequestMapping\(\s*(?:(?:value|path)\s*=\s*)?(?:\{\s*)?"([^"]*)"/.exec(classAttrs))) { prefix = m[1]; framework = 'spring'; }
        else if (/@RestController|@Controller\b(?!\()/.test(classAttrs) && /@(Get|Post|Put|Delete|Patch|Request)Mapping/.test(t.slice(o.start, o.end))) { prefix = ''; framework = 'spring'; }
        else if ((m = /@Path\(\s*"([^"]*)"/.exec(classAttrs))) { prefix = m[1]; framework = 'jaxrs'; }
        else if ((m = /@Controller\(\s*(?:['"`]([^'"`]*)['"`]|\{[^}]*path:\s*['"`]([^'"`]*)['"`][^}]*\})?\s*\)/.exec(classAttrs))) { prefix = m[1] ?? m[2] ?? ''; framework = file.lang === 'java' || file.lang === 'kt' ? 'micronaut' : 'nestjs'; }
        else if ((m = /#\[Route\(\s*['"]([^'"]*)['"]/.exec(classAttrs))) { prefix = m[1]; framework = 'symfony'; }
        else if (/Controller$/.test(o.name) && file.lang === 'php' && /#\[Route\(/.test(x.slice(o.start, o.end))) { prefix = ''; framework = 'symfony'; }
        if (framework == null) continue;
        if (framework === 'nestjs' && ctx.nestPrefix) prefix = joinPath(ctx.nestPrefix, prefix);
        const classAuth = /\[Authorize(?:\(([^)]*)\))?\]/.exec(classAttrs) ?? /@(?:PreAuthorize|Secured|RolesAllowed|UseGuards)\(([^)]*)\)/.exec(classAttrs);
        for (const f of fns.filter((ff) => ff.start > o.start && ff.start < o.end && ff.owner === o.name)) {
          const deco = x.slice(f.decoStart ?? f.start, f.nameIndex ?? f.bodyStart);
          const found = [];
          if (framework === 'aspnet') {
            const route = /\[(?:[^\]]*,\s*)?Route\(\s*"([^"]*)"/.exec(deco)?.[1];
            for (const h of deco.matchAll(/Http(Get|Post|Put|Delete|Patch|Head|Options)(?:\(\s*"([^"]*)")?/g)) found.push({ verb: h[1], sub: h[2] ?? route ?? '' });
          } else if (framework === 'spring' || framework === 'micronaut') {
            for (const h of deco.matchAll(/@(Get|Post|Put|Delete|Patch)(?:Mapping)?\b(?:\(\s*(?:(?:value|path|uri)\s*=\s*)?(?:\{\s*)?"([^"]*)")?/g)) found.push({ verb: h[1], sub: h[2] ?? '' });
            for (const h of deco.matchAll(/@RequestMapping\(([^)]*)\)/g)) {
              const p = /"([^"]*)"/.exec(h[1])?.[1] ?? '';
              const vs = [...h[1].matchAll(/RequestMethod\.(\w+)/g)].map((v) => v[1]);
              for (const v of vs.length ? vs : ['GET']) found.push({ verb: v, sub: p });
            }
          } else if (framework === 'jaxrs') {
            const sub = /@Path\(\s*"([^"]*)"/.exec(deco)?.[1] ?? '';
            for (const h of deco.matchAll(/@(GET|POST|PUT|DELETE|PATCH|HEAD)\b/g)) found.push({ verb: h[1], sub });
          } else if (framework === 'nestjs') {
            for (const h of deco.matchAll(/@(Get|Post|Put|Delete|Patch|All|Head|Options)\(\s*(?:['"`]([^'"`]*)['"`])?/g)) found.push({ verb: h[1] === 'All' ? 'ANY' : h[1], sub: h[2] ?? '' });
          } else if (framework === 'symfony') {
            for (const h of deco.matchAll(/#\[Route\(\s*['"]([^'"]*)['"]([^\]]*)\]/g)) {
              const ms = /methods:\s*\[([^\]]*)\]/.exec(h[2]);
              for (const v of ms ? [...ms[1].matchAll(/['"](\w+)['"]/g)].map((y) => y[1]) : ['ANY']) found.push({ verb: v, sub: h[1] });
            }
          }
          const auth = /\[AllowAnonymous\]|@PermitAll|@Public\(\)/.test(deco) ? 'anonymous'
            : (/\[Authorize(?:\(([^)]*)\))?\]/.exec(deco) ?? /@(?:PreAuthorize|Secured|RolesAllowed|UseGuards)\(([^)]*)\)/.exec(deco) ?? classAuth)?.[0]?.replace(/^\[|\]$/g, '') ?? null;
          for (const h of found) {
            const abs = /^[~/]/.test(h.sub) && framework === 'aspnet';
            add({ verb: h.verb, path: abs ? h.sub.replace(/^~/, '') : joinPath(prefix, h.sub.replace(/\[action\]/gi, f.name)), file, line: f.line, framework, auth, handler: { fn: f }, action: `${o.name}.${f.name}` });
          }
        }
      }
    }

    // ---------------- ASP.NET minimal APIs
    if (file.lang === 'cs') {
      const groups = {};
      for (const m of t.matchAll(/\b(?:var\s+)?(\w+)\s*=\s*(\w+)\s*\.\s*MapGroup\(\s*"/g)) groups[m[1]] = joinPath(groups[m[2]] ?? '', strAt(file, m.index + m[0].length - 1)?.value ?? '');
      for (const m of t.matchAll(/\b(\w+)\s*\.\s*Map(Get|Post|Put|Delete|Patch)\(\s*"/g)) {
        const s = strAt(file, m.index + m[0].length - 1); if (!s) continue;
        const [a, b] = argsRange(file, t.indexOf('(', m.index + m[1].length));
        add({ verb: m[2], path: joinPath(groups[m[1]] ?? '', s.value), file, line: L(m.index), framework: 'aspnet-minimal', handler: handlerFrom(file, s.end + 1, b) });
      }
    }

    // ---------------- Python: FastAPI / Flask / Django / DRF
    if (file.lang === 'py') {
      const routerPrefix = {};
      for (const m of x.matchAll(/^(\w+)\s*=\s*(APIRouter|Blueprint)\(([^)]*)\)/gm)) {
        const p = /(?:prefix|url_prefix)\s*=\s*["']([^"']*)["']/.exec(m[3])?.[1] ?? '';
        routerPrefix[m[1]] = joinPath(ctx.pyMountPrefix(file, m[1]), p);
      }
      for (const f of fns) {
        const deco = x.slice(f.decoStart ?? f.start, f.start);
        for (const d of deco.matchAll(/@(\w+)\.(get|post|put|patch|delete|route|api_route|head|options)\(\s*["']([^"']*)["']([^\n]*)/g)) {
          const verbs = d[2] === 'route' || d[2] === 'api_route' ? ([...(/methods\s*=\s*\[([^\]]*)\]/.exec(d[4])?.[1] ?? '"GET"').matchAll(/["'](\w+)["']/g)].map((v) => v[1])) : [d[2]];
          const prefix = routerPrefix[d[1]] ?? ctx.pyMountPrefix(file, d[1]);
          for (const v of verbs) add({ verb: v, path: joinPath(prefix, d[3]), file, line: f.line, framework: /APIRouter|FastAPI/.test(x) ? 'fastapi' : 'flask', handler: { fn: f } });
        }
      }
      if (/urlpatterns/.test(x)) {
        const prefix = ctx.djangoPrefix(file);
        for (const m of x.matchAll(/\b(?:re_)?path\(\s*r?["']([^"']*)["']\s*,\s*([\w.]+)(\.as_view\(\))?/g)) {
          if (m[2] === 'include') continue;
          const name = m[2].split('.').pop();
          const cands = index.byName.get(name)?.filter((f) => f.side === 'backend') ?? [];
          const owners = index.fns.filter((f) => f.owner === name);
          if (owners.length) {
            for (const f of owners) { const v = f.name.toUpperCase(); if (VERBS.includes(v)) add({ verb: v, path: joinPath(prefix, m[1].replace(/^\^|\$$/g, '')), file, line: L(m.index), framework: 'django', handler: { fn: f } }); }
          } else {
            const deco = cands[0] ? cands[0].file.text.slice(cands[0].decoStart ?? cands[0].start, cands[0].start) : '';
            const av = /@api_view\(\s*(?:\[([^\]]*)\])?/.exec(deco);
            const verbs = av ? (av[1] ? [...av[1].matchAll(/["'](\w+)["']/g)].map((v) => v[1].toUpperCase()) : ['GET']) : ['ANY'];
            for (const v of verbs) add({ verb: v, path: joinPath(prefix, m[1].replace(/^\^|\$$/g, '')), file, line: L(m.index), framework: av ? 'drf' : 'django', handler: cands[0] ? { fn: cands[0] } : null });
          }
        }
        for (const m of x.matchAll(/\.register\(\s*r?["']([^"']*)["']\s*,\s*([\w.]+)/g)) {
          const owner = m[2].split('.').pop();
          const map = { list: ['GET', ''], create: ['POST', ''], retrieve: ['GET', '{pk}'], update: ['PUT', '{pk}'], partial_update: ['PATCH', '{pk}'], destroy: ['DELETE', '{pk}'] };
          const methods = index.fns.filter((f) => f.owner === owner);
          const base = index.ownerBases.get(owner) ?? [];
          const readOnly = base.some((b) => /ReadOnlyModelViewSet/.test(b));
          const isModelViewSet = base.some((b) => /ModelViewSet/.test(b));
          for (const [act, [v, sub]] of Object.entries(map)) {
            const fn = methods.find((f) => f.name === act);
            if (fn || (isModelViewSet && (!readOnly || act === 'list' || act === 'retrieve'))) add({ verb: v, path: joinPath(ctx.djangoPrefix(file), m[1], sub), file, line: L(m.index), framework: 'drf', handler: fn ? { fn } : null, viewset: owner, drfAction: act });
          }
          // extra actions: @action(detail=True, methods=["get"], url_path="x")
          for (const f of methods) {
            const deco = f.file.text.slice(f.decoStart ?? f.start, f.start);
            const a = /@action\(([^)]*)\)/.exec(deco);
            if (!a) continue;
            const verbs = /methods\s*=\s*\[([^\]]*)\]/.exec(a[1]) ? [.../methods\s*=\s*\[([^\]]*)\]/.exec(a[1])[1].matchAll(/["'](\w+)["']/g)].map((v) => v[1].toUpperCase()) : ['GET'];
            const seg = /url_path\s*=\s*r?["']([^"']*)["']/.exec(a[1])?.[1] ?? f.name;
            for (const v of verbs) add({ verb: v, path: joinPath(ctx.djangoPrefix(file), m[1], /detail\s*=\s*True/.test(a[1]) ? '{pk}' : '', seg), file, line: f.line, framework: 'drf', handler: { fn: f }, viewset: owner });
          }
        }
        if (/DefaultRouter\(/.test(x) && /\.register\(/.test(x)) add({ verb: 'GET', path: joinPath(ctx.djangoPrefix(file), ''), file, line: L(x.search(/DefaultRouter\(/)), framework: 'drf', handler: null, builtin: 'DRF API root' });
      }
    }

    // ---------------- JS/TS servers: Express / Fastify / Koa / Hono / Elysia
    if ((file.lang === 'js' || file.lang === 'ts') && file.side === 'backend') {
      const prefix = ctx.jsMountPrefix(file);
      for (const m of t.matchAll(/(?<![\w$])([\w$]+)\s*\.\s*(get|post|put|patch|delete|all|options|head)\s*\(\s*["'`]/g)) {
        const s = strAt(file, m.index + m[0].length - 1); if (!s || !s.value.startsWith('/')) continue;
        if (/^(axios|http|api|client|request|fetch|cache|map|params|headers|searchParams|formData|cookies|store|redis|config|process|env|localStorage|sessionStorage|URLSearchParams|object)$/i.test(m[1])) continue;
        const [a, b] = argsRange(file, t.indexOf('(', m.index + m[1].length + 1));
        const varPrefix = ctx.jsVarPrefix(file, m[1]);
        add({ verb: m[2] === 'all' ? 'ANY' : m[2], path: joinPath(prefix, varPrefix, s.value), file, line: L(m.index), framework: 'express', handler: handlerFrom(file, s.end + 1, b) });
      }
      for (const m of t.matchAll(/\.route\(\s*\{/g)) { // fastify.route({ method, url, handler })
        const e = matchBracket(t, m.index + m[0].length - 1); const obj = x.slice(m.index, e);
        const url = /url:\s*["'`]([^"'`]+)/.exec(obj)?.[1]; if (!url) continue;
        const verbs = [...(/method:\s*(\[[^\]]*\]|["'`]\w+["'`])/.exec(obj)?.[1] ?? "'GET'").matchAll(/["'`](\w+)["'`]/g)].map((v) => v[1]);
        const h = /handler:\s*/.exec(t.slice(m.index, e));
        for (const v of verbs) add({ verb: v, path: joinPath(prefix, url), file, line: L(m.index), framework: 'fastify', handler: h ? handlerFrom(file, m.index + h.index + h[0].length, e) : null });
      }
      for (const m of t.matchAll(/\.route\(\s*["'`]/g)) { // router.route('/x').get(h).post(h)
        const s = strAt(file, m.index + m[0].length - 1); if (!s) continue;
        const tail = t.slice(s.end, s.end + 2000);
        const chain = /^["'`]\s*\)((?:\s*\.\s*(?:get|post|put|patch|delete|all)\s*\([^;]*?\))+)/.exec(tail); if (!chain) continue;
        const chainStart = s.end + chain[0].length - chain[1].length;
        for (const c of chain[1].matchAll(/\.\s*(get|post|put|patch|delete|all)\s*\(/g)) {
          const [a, b] = argsRange(file, chainStart + c.index + c[0].length - 1);
          add({ verb: c[1] === 'all' ? 'ANY' : c[1], path: joinPath(prefix, s.value), file, line: L(m.index), framework: 'express', handler: handlerFrom(file, a, b) });
        }
      }
    }
    // Next.js route handlers / SvelteKit +server / Nuxt server/api / Next pages/api
    if (file.lang === 'js' || file.lang === 'ts') {
      let route = null, framework = null;
      let mm;
      if ((mm = /(?:^|\/)app\/(.*?)\/?route\.[jt]sx?$/.exec(file.rel))) { route = fileRoute(mm[1]); framework = 'nextjs'; }
      else if ((mm = /(?:^|\/)src\/routes\/(.*?)\/?\+server\.[jt]s$/.exec(file.rel))) { route = fileRoute(mm[1]); framework = 'sveltekit'; }
      else if ((mm = /(?:^|\/)server\/(api|routes)\/(.*?)(?:\.(get|post|put|patch|delete))?\.[jt]s$/.exec(file.rel))) {
        route = joinPath(mm[1] === 'api' ? 'api' : '', fileRoute(mm[2].replace(/\/?index$/, ''))); framework = 'nuxt';
        const fn = fns.find((f) => f.name === 'defineEventHandler') ?? null;
        const h = /defineEventHandler\(/.exec(t);
        add({ verb: mm[3] ?? 'ANY', path: route, file, line: 1, framework, handler: h ? handlerFrom(file, h.index + h[0].length, argsRange(file, h.index + h[0].length - 1)[1]) : fn ? { fn } : null });
        route = null;
      } else if ((mm = /(?:^|\/)pages\/api\/(.*?)\.[jt]sx?$/.exec(file.rel))) {
        const def = fns.find((f) => /export\s+default/.test(t.slice(Math.max(0, f.start - 30), f.start + 30))) ?? fns[0];
        add({ verb: 'ANY', path: joinPath('api', fileRoute(mm[1].replace(/\/?index$/, ''))), file, line: 1, framework: 'nextjs', handler: def ? { fn: def } : null });
      }
      if (route != null) {
        for (const f of fns) if (VERBS.includes(f.name) && /export/.test(t.slice(Math.max(0, f.start - 40), f.start + 20))) add({ verb: f.name, path: route, file, line: f.line, framework, handler: { fn: f } });
      }
    }

    // ---------------- Go: net/http (1.22 patterns), gorilla, gin, echo, fiber, chi
    if (file.lang === 'go') {
      const prefixes = {};
      for (const m of t.matchAll(/\b(\w+)\s*:?=\s*(\w+)\s*\.\s*(?:Group|Route|PathPrefix|Mount)\(\s*"/g)) prefixes[m[1]] = joinPath(prefixes[m[2]] ?? '', strAt(file, m.index + m[0].length - 1)?.value ?? '');
      const closurePrefix = [];
      for (const m of t.matchAll(/\b\w+\s*\.\s*(?:Route|Group)\(\s*"[^"]*"\s*,\s*func\s*\([^)]*\)\s*\{/g)) {
        const open = m.index + m[0].length - 1; closurePrefix.push({ a: open, b: matchBracket(t, open), p: strAt(file, m.index)?.value ?? '' });
      }
      const outer = (pos) => closurePrefix.filter((c) => c.a < pos && c.b > pos).map((c) => c.p);
      for (const m of t.matchAll(/\b(\w+)\s*\.\s*(HandleFunc|Handle|GET|POST|PUT|PATCH|DELETE|Get|Post|Put|Patch|Delete|Any|Method)\(\s*(?:"(\w+)"\s*,\s*)?"/g)) {
        const s = strAt(file, m.index + m[0].length - 1); if (!s) continue;
        let verb = m[3] ?? (/^(HandleFunc|Handle)$/.test(m[2]) ? null : m[2]);
        let path = s.value;
        const pm = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)$/.exec(path);
        if (pm) { verb = pm[1]; path = pm[2]; }
        if (!path.startsWith('/')) continue;
        const [a, b] = argsRange(file, t.indexOf('(', m.index + m[1].length));
        const methods = /^\s*\.\s*Methods\(\s*"(\w+)"/.exec(t.slice(b + 1, b + 80)) ? /"(\w+)"/.exec(x.slice(b + 1, b + 80))[1] : null;
        add({ verb: verb ?? methods ?? 'ANY', path: joinPath(...outer(m.index), prefixes[m[1]] ?? '', path), file, line: L(m.index), framework: 'go-http', handler: handlerFrom(file, s.end + 1, b), auth: /\b(admin|signedIn|auth\w*|requireAuth|protected|anon\w*)\(/i.exec(t.slice(s.end, b))?.[1] ?? null });
      }
    }

    // ---------------- PHP Laravel
    if (file.lang === 'php' && /Route::/.test(t)) {
      const filePrefix = /routes\/api\.php$/.test(file.rel) ? 'api' : '';
      const groups = [];
      for (const m of t.matchAll(/Route::prefix\(\s*['"]/g)) {
        const p = strAt(file, m.index + m[0].length - 1)?.value ?? '';
        const g = /->group\(\s*function\s*\([^)]*\)\s*(?:use\s*\([^)]*\)\s*)?\{/.exec(t.slice(m.index, m.index + 300));
        if (g) { const open = m.index + g.index + g[0].length - 1; groups.push({ a: open, b: matchBracket(t, open), p }); }
      }
      const outer = (pos) => groups.filter((g) => g.a < pos && g.b > pos).map((g) => g.p);
      for (const m of t.matchAll(/Route::(get|post|put|patch|delete|any)\(\s*['"]/g)) {
        const s = strAt(file, m.index + m[0].length - 1); if (!s) continue;
        const [a, b] = argsRange(file, m.index + m[0].length - 2);
        add({ verb: m[1] === 'any' ? 'ANY' : m[1], path: joinPath(filePrefix, ...outer(m.index), s.value), file, line: L(m.index), framework: 'laravel', handler: handlerFrom(file, s.end + 1, b) });
      }
      for (const m of x.matchAll(/Route::(apiResource|resource)\(\s*['"]([^'"]+)['"]\s*,\s*([\w\\]+)::class/g)) {
        const owner = m[3].split('\\').pop();
        const acts = [['index', 'GET', ''], ['store', 'POST', ''], ['show', 'GET', '{id}'], ['update', 'PUT', '{id}'], ['update', 'PATCH', '{id}'], ['destroy', 'DELETE', '{id}']];
        if (m[1] === 'resource') acts.push(['create', 'GET', 'create'], ['edit', 'GET', '{id}/edit']);
        for (const [act, v, sub] of acts) {
          const fn = index.fns.find((f) => f.owner === owner && f.name === act);
          if (fn) add({ verb: v, path: joinPath(filePrefix, ...outer(m.index), m[2], sub), file, line: L(m.index), framework: 'laravel', handler: { fn } });
        }
      }
    }

    // ---------------- Ruby: Rails routes.rb, Sinatra
    if (file.lang === 'rb') {
      if (/routes\.rb$/.test(file.rel)) {
        const lines = x.split('\n');
        const stack = [];
        lines.forEach((ln, i) => {
          const indent = ln.match(/^\s*/)[0].length;
          while (stack.length && stack[stack.length - 1].indent >= indent && /^\s*end\b/.test(ln)) { stack.pop(); return; }
          let m;
          const prefix = stack.map((s) => s.p);
          if ((m = /^\s*(?:namespace|scope)\s+[:'"]?([\w/]+)['"]?.*\bdo\b/.exec(ln))) { stack.push({ indent, p: m[1] }); return; }
          if ((m = /^\s*resources?\s+:(\w+)(.*)$/.exec(ln))) {
            const only = /only:\s*\[([^\]]*)\]/.exec(m[2]); const allowed = only ? [...only[1].matchAll(/:(\w+)/g)].map((y) => y[1]) : null;
            const owner = camel(m[1]) + 'Controller';
            const acts = [['index', 'GET', ''], ['create', 'POST', ''], ['show', 'GET', ':id'], ['update', 'PATCH', ':id'], ['destroy', 'DELETE', ':id']];
            for (const [act, v, sub] of acts) {
              if (allowed && !allowed.includes(act)) continue;
              const fn = index.fns.find((f) => f.owner === owner && f.name === act);
              add({ verb: v, path: joinPath(...prefix, m[1], sub), file, line: i + 1, framework: 'rails', handler: fn ? { fn } : null });
            }
            if (/\bdo\b/.test(m[2])) stack.push({ indent, p: `${m[1]}/:${singular(m[1])}_id` });
            return;
          }
          if ((m = /^\s*(get|post|put|patch|delete)\s+['"]([^'"]+)['"](.*)$/.exec(ln))) {
            const pos = file.lineStarts[i];
            add({ verb: m[1], path: joinPath(...prefix, m[2]), file, line: i + 1, framework: 'rails', handler: handlerFrom(file, pos, pos + ln.length) });
          }
          if (/\bdo\s*(\|[^|]*\|)?\s*$/.test(ln)) stack.push({ indent, p: '' });
        });
      } else {
        for (const m of t.matchAll(/^(\s*)(get|post|put|patch|delete)\s+['"]/gm)) { // Sinatra
          const s = strAt(file, m.index + m[0].length - 1); if (!s || !s.value.startsWith('/')) continue;
          const end = new RegExp(`^${m[1]}end\\b`, 'm').exec(t.slice(s.end)); const b = end ? s.end + end.index : s.end + 400;
          add({ verb: m[2], path: s.value, file, line: L(m.index), framework: 'sinatra', handler: { range: [s.end, b] } });
        }
      }
    }
  }
  return eps;
}

function fileRoute(p) {
  return joinPath(...p.split('/').filter((seg) => seg && !/^\(.*\)$/.test(seg) && !seg.startsWith('@')).map((seg) => seg.replace(/^\[\.\.\.(\w+)\]$/, '{*$1}').replace(/^\[\[?(\w+)\]?\]$/, '{$1}').replace(/^\$(\w+)$/, '{$1}')));
}
export { fileRoute };

/** Router mount prefixes for JS servers (app.use('/api/customers', customersRouter)) and Python routers. */
export function buildMountContext(files, index, knownPaths, aliases) {
  const jsPrefixByFile = new Map();
  const jsVarPrefix = new Map(); // file -> { var -> prefix }
  let nestPrefix = null;
  for (const file of files) {
    if (file.lang !== 'js' && file.lang !== 'ts') continue;
    const t = file.masked;
    const imports = parseImports(file);
    const g = /setGlobalPrefix\(\s*["'`]/.exec(t); if (g) nestPrefix = file.strings.find((s) => s.start >= g.index)?.value ?? null;
    for (const m of t.matchAll(/\b(\w+)\s*\.\s*(?:use|register|route|basePath)\(\s*["'`]/g)) {
      const s = file.strings.find((x) => x.start >= m.index + m[0].length - 1); if (!s || !s.value.startsWith('/')) continue;
      const rest = t.slice(s.end + 1, s.end + 300);
      const id = /^\s*,\s*(?:[\w$.]+\s*,\s*)*(?:require\(\s*["'`]|([\w$]+))/.exec(rest);
      if (!id) continue;
      let target = null;
      if (id[1]) {
        const imp = imports.find((i) => i.names.includes(id[1]));
        if (imp) target = resolveImport(file.path, imp.spec, aliases, knownPaths);
        else { const map = jsVarPrefix.get(file) ?? {}; map[id[1]] = s.value; jsVarPrefix.set(file, map); }
      } else { const rs = file.strings.find((x) => x.start > s.end + 1 && x.start < s.end + 300); if (rs) target = resolveImport(file.path, rs.value, aliases, knownPaths); }
      if (target) jsPrefixByFile.set(target, joinPath(jsPrefixByFile.get(file.path) ?? '', s.value));
    }
    for (const m of t.matchAll(/\bregister\(\s*([\w$]+)\s*,\s*\{[^}]*prefix:\s*["'`]/g)) {
      const s = file.strings.find((x) => x.start >= m.index + m[0].length - 1);
      const imp = imports.find((i) => i.names.includes(m[1]));
      const target = imp ? resolveImport(file.path, imp.spec, aliases, knownPaths) : null;
      if (target && s) jsPrefixByFile.set(target, s.value);
    }
    // Hono/Express sub-app mounting: const api = new Hono().basePath('/api')
    for (const m of t.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*new\s+\w+\([^)]*\)\s*\.basePath\(\s*["'`]/g)) {
      const s = file.strings.find((x) => x.start >= m.index + m[0].length - 1);
      const map = jsVarPrefix.get(file) ?? {}; map[m[1]] = s?.value ?? ''; jsVarPrefix.set(file, map);
    }
  }
  // Python include_router / register_blueprint
  const pyMounts = []; // { module, varName, prefix }
  const djangoIncludes = []; // { module path (dots), prefix }
  for (const file of files) {
    if (file.lang !== 'py') continue;
    for (const m of file.text.matchAll(/\.(?:include_router|register_blueprint)\(\s*([\w.]+)(?:[^)]*?(?:prefix|url_prefix)\s*=\s*["']([^"']*)["'])?/g)) {
      const parts = m[1].split('.');
      pyMounts.push({ module: parts.length > 1 ? parts[parts.length - 2] : null, varName: parts[parts.length - 1], prefix: m[2] ?? '', from: file });
    }
    for (const m of file.text.matchAll(/path\(\s*r?["']([^"']*)["']\s*,\s*include\(\s*["']([\w.]+)["']/g)) djangoIncludes.push({ module: m[2], prefix: m[1] });
  }
  const modName = (file) => basename(file.rel).replace(/\.py$/, '');
  return {
    nestPrefix,
    jsMountPrefix: (file) => jsPrefixByFile.get(file.path) ?? '',
    jsVarPrefix: (file, v) => jsVarPrefix.get(file)?.[v] ?? '',
    pyMountPrefix: (file, varName) => {
      const hits = pyMounts.filter((p) => p.varName === varName && (p.module === modName(file) || (!p.module && p.from === file)));
      return hits[0]?.prefix ?? '';
    },
    djangoPrefix: (file) => {
      const dotted = file.rel.replace(/\.py$/, '').split('/').join('.');
      const hit = djangoIncludes.find((d) => dotted.endsWith(d.module));
      return hit ? hit.prefix : '';
    },
  };
}
