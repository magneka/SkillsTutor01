#!/usr/bin/env node
// create3d-graph extractor: scans a project and writes graph.json + index.html (3D viewer).
// Layers: page (frontend routes) -> endpoint (HTTP routes) -> method (service/business functions) -> query (data-access functions) -> table (tables, views, procedures, functions, triggers)
//
// Usage: node extract.mjs [projectRoot] [--out <dir>] [--name <title>] [--exclude <regex>]... [--overrides <file>] [--no-html] [--verbose]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname, basename, relative, sep } from 'node:path';
import { walk, loadFile, loadAliases, parseImports, resolveImport, JS_LANGS } from './lib/source.mjs';
import { CodeIndex, callsIn, tagsIn, roleOf } from './lib/code.mjs';
import { Database, dbAccessIn, opFromMethod, normTable, tableRefs } from './lib/database.mjs';
import { findEndpoints, buildMountContext, normPath } from './lib/backend.mjs';
import { findPages, analyzeClients, httpCallsIn, matchEndpoint, pageOwnedFiles, angularSelectors, templateTags } from './lib/frontend.mjs';
import { buildHtml } from './build-viewer.mjs';

// ------------------------------------------------------------------ args
const argv = process.argv.slice(2);
const opt = { exclude: [] };
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--out') opt.out = argv[++i];
  else if (a === '--name') opt.name = argv[++i];
  else if (a === '--exclude') opt.exclude.push(argv[++i]);
  else if (a === '--overrides') opt.overrides = argv[++i];
  else if (a === '--no-html') opt.noHtml = true;
  else if (a === '--verbose') opt.verbose = true;
  else if (a === '--help' || a === '-h') { console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 6).join('\n')); process.exit(0); }
  else pos.push(a);
}
const ROOT = resolve(pos[0] ?? '.');
const OUT = resolve(opt.out ?? join(ROOT, 'graph3d'));
const configPath = join(OUT, 'graph3d.config.json');
const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {};
opt.exclude.push(...(config.exclude ?? []));
const warnings = [];
const warn = (w) => { warnings.push(w); if (opt.verbose) console.warn('  ! ' + w); };

// ------------------------------------------------------------------ load sources
const t0 = Date.now();
const files = walk(ROOT, { exclude: opt.exclude }).map(loadFile);
const known = new Set(files.map((f) => f.path));
const fileByPath = new Map(files.map((f) => [f.path, f]));
const aliases = loadAliases(ROOT);

// package.json -> frontend / backend JS packages
const FE_DEPS = ['react', 'react-dom', 'vue', '@angular/core', 'svelte', '@sveltejs/kit', 'next', 'nuxt', 'solid-js', 'preact', '@remix-run/react', 'astro', 'lit', '@builder.io/qwik', 'react-native', 'expo'];
const pkgs = [];
const findPkgs = (dir, depth) => {
  if (depth > 4) return;
  const p = join(dir, 'package.json');
  if (existsSync(p)) {
    try { const j = JSON.parse(readFileSync(p, 'utf8')); pkgs.push({ dir, deps: new Set(Object.keys({ ...j.dependencies, ...j.devDependencies, ...j.peerDependencies })) }); } catch { /* */ }
  }
};
for (const d of new Set(files.map((f) => dirname(f.path)))) for (let cur = d; cur.startsWith(ROOT); cur = dirname(cur)) { if (!pkgs.some((p) => p.dir === cur)) findPkgs(cur, 0); if (cur === ROOT) break; }
const pkgOf = (f) => pkgs.filter((p) => f.path.startsWith(p.dir + sep)).sort((a, b) => b.dir.length - a.dir.length)[0] ?? { dir: ROOT, deps: new Set() };
const isFePkg = (p) => FE_DEPS.some((d) => p.deps.has(d));
const SERVER_FILE = /(^|\/)(app\/(.*\/)?route\.[jt]sx?|pages\/api\/|src\/routes\/(.*\/)?\+(server|page\.server|layout\.server)\.[jt]s|server\/(api|routes|middleware)\/|api\/.*\.(server)\.)/;
for (const f of files) {
  if (f.lang === 'sql' || f.lang === 'prisma') { f.side = 'db'; continue; }
  if (f.lang === 'vue' || f.lang === 'svelte') { f.side = 'frontend'; continue; }
  if (JS_LANGS.has(f.lang)) { f.side = isFePkg(pkgOf(f)) && !SERVER_FILE.test(f.rel) ? 'frontend' : 'backend'; continue; }
  f.side = 'backend';
}
const codeFiles = files.filter((f) => f.side !== 'db');
const feFiles = files.filter((f) => f.side === 'frontend');
const beFiles = files.filter((f) => f.side === 'backend');

// ------------------------------------------------------------------ code index + database
const index = new CodeIndex();
for (const f of codeFiles) index.addFile(f, f.side);
// bare calls to imported functions (JS/TS): resolve through the caller's import statements
const importMaps = new Map();
index.importResolver = (file, name) => {
  if (!JS_LANGS.has(file.lang)) return null;
  if (!importMaps.has(file.path)) {
    const m = new Map();
    for (const imp of parseImports(file)) { const target = resolveImport(file.path, imp.spec, aliases, known); if (target) for (const n of imp.names) m.set(n, target); }
    importMaps.set(file.path, m);
  }
  return importMaps.get(file.path).get(name) ?? null;
};
const db = new Database();
for (const f of files) {
  if (f.lang === 'sql') db.parseSql(f);
  else if (f.lang === 'prisma') db.parsePrisma(f);
}
for (const f of beFiles) db.scanCode(f);
db.finish();

// ------------------------------------------------------------------ endpoints
const mount = buildMountContext(beFiles, index, known, aliases);
let endpoints = findEndpoints(beFiles, index, mount);
{ // dedupe by verb + normalized path
  const seen = new Map();
  for (const e of endpoints) {
    e.norm = normPath(e.path); e.segs = e.norm.split('/').filter(Boolean);
    const k = `${e.verb} ${e.norm}`;
    if (!seen.has(k)) seen.set(k, e); else if (!seen.get(k).handler && e.handler) seen.set(k, e);
  }
  endpoints = [...seen.values()];
}

// ------------------------------------------------------------------ graph
const nodes = new Map();
const links = new Map();
const addNode = (n) => { if (!nodes.has(n.id)) nodes.set(n.id, n); return nodes.get(n.id); };
const addLink = (source, target, kind, extra = {}) => { const k = `${source}|${target}|${kind}`; if (!links.has(k)) links.set(k, { source, target, kind, ...extra }); };
const LAYER = { page: 0, endpoint: 1, method: 2, query: 3, table: 4 };

// tables, views, routines
for (const [key, o] of db.objects) addNode({ id: `table:${key}`, type: 'table', subtype: o.kind === 'inferred' ? 'table' : o.kind, name: o.name, file: o.file, line: o.line, columns: o.columns, body: o.body, inferred: o.inferred || undefined, entity: o.entity });
for (const fk of db.fks) addLink(`table:${fk.from}`, `table:${fk.to}`, 'foreign-key', { label: fk.label });
for (const u of db.uses) addLink(`table:${u.from}`, `table:${u.to}`, u.op === 'exec' ? 'exec' : u.op === 'trigger' ? 'trigger' : u.op, { label: u.op === 'trigger' ? 'trigger on' : undefined });

// --- backend traversal
const infoMemo = new Map();
const GENERIC_REPO = /^(Repository|IRepository|DbSet|CrudRepository|JpaRepository|Model|Collection|EntityRepository|MongoRepository)$/;
function info(fn) {
  if (infoMemo.has(fn)) return infoMemo.get(fn);
  const res = { callees: new Set(), db: [], synthetic: [], folded: [] };
  infoMemo.set(fn, res);
  const seen = new Set([fn]);
  const collect = (f) => {
    res.db.push(...dbAccessIn(f, db));
    for (const call of callsIn(f.file, f.bodyStart, f.bodyEnd)) {
      const found = index.resolve(call, f).slice(0, 4);
      if (!found.length) {
        if (!call.recv) continue;
        const types = index.declaredTypes(call.recv, f);
        for (const ty of types) {
          const annotated = db.repoQueries.get(`${ty.type}.${call.name}`);
          if (annotated) {
            const refs = tableRefs(annotated, db);
            if (refs.length) { res.synthetic.push({ id: `query:${ty.type}.${call.name}`, name: `${ty.type}.${call.name}`, tables: refs, sql: annotated.replace(/\s+/g, ' ').trim() }); break; }
          }
          let ent = db.repoEntity.get(ty.type);
          if (!ent && ty.generic && GENERIC_REPO.test(ty.type)) ent = ty.generic.split(',')[0].trim().split('.').pop();
          const e = ent ? db.entities.get(ent) : null;
          if (e?.table) { res.synthetic.push({ id: `query:${ty.type === 'Repository' || GENERIC_REPO.test(ty.type) ? ent + 'Repository' : ty.type}.${call.name}`, name: `${GENERIC_REPO.test(ty.type) ? ent + 'Repository' : ty.type}.${call.name}`, table: e.table, op: opFromMethod(call.name) }); break; }
        }
        continue;
      }
      for (const g of found) {
        if (g.side !== 'backend') continue;
        if (g.visibility === 'private' && g.owner && g.owner === f.owner && !seen.has(g)) { seen.add(g); res.folded.push(g.name); collect(g); }
        else if (g !== fn) res.callees.add(g);
      }
    }
  };
  collect(fn);
  return res;
}
const leadsMemo = new Map();
function leadsToDb(fn, stack = new Set()) {
  if (leadsMemo.has(fn)) return leadsMemo.get(fn);
  if (stack.has(fn)) return false;
  stack.add(fn);
  const i = info(fn);
  const r = i.db.length > 0 || i.synthetic.length > 0 || [...i.callees].some((c) => leadsToDb(c, stack));
  stack.delete(fn);
  leadsMemo.set(fn, r);
  return r;
}
const isDataFn = (fn) => fn.role === 3 || /(Repository|Repo|Dao|DAO|Store|Queries|Mapper|Gateway)$/.test(fn.owner ?? '');
const fnNodeId = new Map();
const usedIds = new Set();
function idFor(prefix, name, fn) {
  if (fnNodeId.has(fn)) return fnNodeId.get(fn);
  let id = `${prefix}:${name}`;
  if (usedIds.has(id)) id = `${prefix}:${name} (${fn.file.rel})`;
  usedIds.add(id); fnNodeId.set(fn, id);
  return id;
}
const sqlPreview = (accesses) => [...new Set(accesses.filter((a) => a.via === 'sql').map((a) => a.detail))].join(';\n\n').slice(0, 4000) || undefined;
function linkDb(fromId, accesses) {
  for (const a of accesses) addLink(fromId, `table:${normTable(a.table)}`, a.op);
}
function inlineQueries(fromId, fn, i) {
  // a non-data function touching the DB directly: one query node per ORM call / one per function for raw SQL
  const sql = i.db.filter((a) => a.via === 'sql' || a.via === 'routine' || a.via === 'builder');
  if (sql.length) {
    const qid = `query:${fn.qname} (inline)`;
    addNode({ id: qid, type: 'query', name: `${fn.qname} (inline)`, file: fn.file.rel, line: fn.line, sql: sqlPreview(sql), via: [...new Set(sql.map((a) => a.via))].join(',') });
    addLink(fromId, qid, 'calls'); linkDb(qid, sql);
  }
  for (const a of i.db.filter((x) => x.via === 'orm' || x.via === 'validation')) {
    const qid = `query:${a.detail}`;
    addNode({ id: qid, type: 'query', name: a.detail, via: a.via, file: fn.file.rel, line: fn.line });
    addLink(fromId, qid, 'calls'); linkDb(qid, [a]);
  }
  for (const s of i.synthetic) {
    addNode({ id: s.id, type: 'query', name: s.name, via: 'repository', sql: s.sql });
    addLink(fromId, s.id, 'calls');
    for (const t of s.tables ?? [{ table: s.table, op: s.op }]) addLink(s.id, `table:${normTable(t.table)}`, t.op);
  }
}
const visiting = new Set();
function visit(fn) {
  if (fnNodeId.has(fn) && nodes.has(fnNodeId.get(fn))) return fnNodeId.get(fn);
  const i = info(fn);
  const direct = i.db.length > 0;
  const asQuery = direct && (isDataFn(fn) || (fn.role !== 1 && fn.role !== 2 && ![...i.callees].some((c) => leadsToDb(c))));
  const id = idFor(asQuery ? 'query' : 'method', fn.qname, fn);
  addNode({ id, type: asQuery ? 'query' : 'method', name: fn.qname, file: fn.file.rel, line: fn.line, helpers: i.folded.length ? i.folded : undefined, sql: asQuery ? sqlPreview(i.db) : undefined, signature: fn.signature });
  if (visiting.has(fn)) return id;
  visiting.add(fn);
  if (asQuery) { linkDb(id, i.db); for (const s of i.synthetic) { addNode({ id: s.id, type: 'query', name: s.name, via: 'repository', sql: s.sql }); addLink(id, s.id, 'calls'); for (const t of s.tables ?? [{ table: s.table, op: s.op }]) addLink(s.id, `table:${normTable(t.table)}`, t.op); } }
  else inlineQueries(id, fn, i);
  for (const c of i.callees) if (leadsToDb(c)) addLink(id, visit(c), 'calls');
  visiting.delete(fn);
  return id;
}

for (const e of endpoints) {
  const id = `endpoint:${e.verb} ${e.path}`;
  e.id = id;
  addNode({ id, type: 'endpoint', name: `${e.verb} ${e.path}`, verb: e.verb, path: e.path, framework: e.framework, auth: e.auth ?? undefined, action: e.action ?? (e.handler?.fn ? e.handler.fn.qname : undefined), file: e.file.rel, line: e.line });
  let h = e.handler?.fn;
  if (!h && e.handler?.range) {
    const [a, b] = e.handler.range;
    const encl = index.fns.filter((f) => f.file === e.file && f.bodyStart <= a && f.bodyEnd >= b).sort((x, y) => y.bodyStart - x.bodyStart)[0];
    h = { name: '(inline)', qname: `${e.verb} ${e.path}`, file: e.file, bodyStart: a, bodyEnd: b, start: a, owner: encl?.owner ?? null, recvVar: encl?.recvVar ?? null, side: 'backend', role: 1, visibility: 'public', line: e.line, signature: '' };
  }
  if (!h && e.drfAction && e.viewset) {
    // DRF ModelViewSet default action: the router + mixins do the work on the view's model
    const ent = db.ownerModel.get(e.viewset), table = db.entities.get(ent)?.table;
    if (table) {
      const op = { list: 'read', retrieve: 'read', create: 'insert', update: 'update', partial_update: 'update', destroy: 'delete' }[e.drfAction];
      const qid = `query:${e.viewset}.${e.drfAction}`;
      addNode({ id: qid, type: 'query', name: `${e.viewset}.${e.drfAction}`, via: 'drf', file: e.file.rel, line: e.line });
      addLink(id, qid, 'calls'); addLink(qid, `table:${table}`, op);
      if (op === 'insert' || op === 'update') for (const fk of db.fks) if (fk.from === table && fk.to !== table) addLink(qid, `table:${fk.to}`, 'read'); // serializer validates FK ids
      if (op === 'delete') for (const fk of db.fks) if (fk.to === table && fk.cascade) addLink(qid, `table:${fk.from}`, 'delete'); // ON DELETE CASCADE
      const gq = index.fns.find((f) => f.owner === e.viewset && f.name === 'get_queryset');
      if (gq && op !== 'insert' && leadsToDb(gq)) addLink(id, visit(gq), 'calls');
    }
    continue;
  }
  if (!h) { if (!e.builtin) warn(`endpoint ${e.verb} ${e.path} (${e.file.rel}:${e.line}): handler not resolved`); continue; }
  const i = info(h);
  inlineQueries(id, h, i);
  for (const c of i.callees) {
    if (leadsToDb(c) || (c.role === 2 && !/^(new|New)[A-Z]/.test(c.name))) addLink(id, visit(c), 'calls');
  }
}

// every data-access function is part of the DB layer, even when no endpoint reaches it (seeders, jobs, unused code)
for (const fn of index.fns) {
  if (fn.side !== 'backend' || !isDataFn(fn) || fnNodeId.has(fn)) continue;
  if (info(fn).db.length) visit(fn);
}

// --- frontend pages
const pages = findPages(feFiles, { pkgOf, aliases, known });
const clients = analyzeClients(feFiles, index);
const importsCache = new Map();
const importsOf = (p) => {
  if (!importsCache.has(p)) {
    const f = fileByPath.get(p);
    importsCache.set(p, f && JS_LANGS.has(f.lang) ? parseImports(f).map((i) => resolveImport(p, i.spec, aliases, known)).filter(Boolean) : []);
  }
  return importsCache.get(p);
};
const importers = new Map();
for (const f of feFiles) for (const d of importsOf(f.path)) { if (!importers.has(d)) importers.set(d, new Set()); importers.get(d).add(f.path); }
const pageFiles = new Set(pages.map((p) => p.file.path));
const ctxFe = { importsOf, importersOf: (p) => importers.get(p) ?? new Set(), isPageFile: (p) => pageFiles.has(p), fileByPath };
const selectors = angularSelectors(feFiles);
const epIndex = endpoints;
const unmatched = new Map();

for (const p of pages) {
  const pid = `page:${p.path}${pages.filter((q) => q.path === p.path).length > 1 ? ` (${basename(p.file.rel)})` : ''}`;
  p.id = pid;
  addNode({ id: pid, type: 'page', name: `${p.component ?? basename(p.file.rel).replace(/\.[^.]+$/, '')} (${p.path})`, path: p.path, framework: p.framework, file: p.file.rel, line: 1, routeFile: p.routeFile, matchedBy: p.matchedBy });
  const owned = pageOwnedFiles(p, ctxFe);
  const calls = [];
  const http = [];
  const visitedFns = new Set();
  const queue = [];
  const enqueueCalls = (file, list, caller) => {
    for (const c of list) {
      const r = clients.rtk.get(c.name);
      if (r) { http.push(r); continue; }
      const callerCtx = caller ?? index.fns.filter((f) => f.file === file && f.bodyStart <= (c.index ?? 0) && f.bodyEnd >= (c.index ?? 0)).sort((x, y) => y.bodyStart - x.bodyStart)[0] ?? { file, owner: null, side: 'frontend', role: 0, bodyStart: 0, bodyEnd: file.text.length, start: 0 };
      for (const g of index.resolve(c, callerCtx)) if (!visitedFns.has(g) && !owned.includes(g.file) && !(pageFiles.has(g.file.path) && g.file !== p.file)) { visitedFns.add(g); queue.push({ fn: g, depth: 1 }); }
    }
  };
  for (const f of owned) {
    http.push(...httpCallsIn(f, 0, f.text.length, clients).map((h) => ({ ...h, file: f })));
    const list = [...callsIn(f, 0, f.text.length), ...(/\.(tsx|jsx|vue|svelte)$/.test(f.rel) ? tagsIn(f, 0, f.text.length) : [])];
    enqueueCalls(f, list, null);
  }
  if (p.file.lang === 'ts') enqueueCalls(p.file, templateTags(p, selectors), null);
  while (queue.length) {
    const { fn, depth } = queue.shift();
    http.push(...httpCallsIn(fn.file, fn.bodyStart, fn.bodyEnd, clients).map((h) => ({ ...h, file: fn.file })));
    if (depth >= 6) continue;
    const list = [...callsIn(fn.file, fn.bodyStart, fn.bodyEnd), ...(/\.(tsx|jsx)$/.test(fn.file.rel) ? tagsIn(fn.file, fn.bodyStart, fn.bodyEnd) : [])];
    for (const c of list) {
      const r = clients.rtk.get(c.name);
      if (r) { http.push(r); continue; }
      for (const g of index.resolve(c, fn)) if (!visitedFns.has(g) && !(pageFiles.has(g.file.path) && g.file !== p.file)) { visitedFns.add(g); queue.push({ fn: g, depth: depth + 1 }); }
    }
  }
  for (const h of http) {
    const hits = matchEndpoint(h, epIndex);
    const kind = h.verb === 'GET' || h.verb === 'HEAD' ? 'fetches' : 'mutates';
    if (hits.length) for (const e of hits) addLink(pid, e.id, kind, { label: h.via });
    else {
      const key = `${h.verb} ${normPath(h.url.replace(/^(\$\{[^}]*\})+/, '')) }`;
      const id = `endpoint:? ${key}`;
      if (!unmatched.has(id)) { unmatched.set(id, h); warn(`no backend route for ${h.verb} ${h.url} (${h.file?.rel ?? ''}:${h.line ?? ''})`); }
      addNode({ id, type: 'endpoint', name: `${h.verb} ${h.url.replace(/\$\{[^}]*\}/g, '{…}')}`, verb: h.verb, path: h.url, unmatched: true, file: h.file?.rel, line: h.line });
      addLink(pid, id, kind, { label: h.via });
    }
  }
}

// ------------------------------------------------------------------ overrides
const overridesPath = opt.overrides ? resolve(opt.overrides) : join(OUT, 'graph3d.overrides.json');
if (existsSync(overridesPath)) {
  const ov = JSON.parse(readFileSync(overridesPath, 'utf8'));
  const ex = (ov.exclude ?? []).map((r) => new RegExp(r));
  for (const id of [...nodes.keys()]) if (ex.some((r) => r.test(id))) nodes.delete(id);
  for (const n of ov.nodes ?? []) nodes.set(n.id, { ...(nodes.get(n.id) ?? {}), ...n });
  for (const l of ov.links ?? []) addLink(l.source, l.target, l.kind ?? 'calls', l.label ? { label: l.label } : {});
  for (const r of ov.removeLinks ?? []) for (const [k, l] of links) if (l.source === r.source && l.target === r.target && (!r.kind || r.kind === l.kind)) links.delete(k);
  for (const [id, name] of Object.entries(ov.rename ?? {})) if (nodes.has(id)) nodes.get(id).name = name;
  console.log(`applied overrides from ${relative(process.cwd(), overridesPath)}`);
}

// ------------------------------------------------------------------ output
const linkList = [...links.values()].filter((l) => nodes.has(l.source) && nodes.has(l.target));
const nodeList = [...nodes.values()].map((n) => ({ ...n, layer: LAYER[n.type] }));
const degree = new Map();
for (const l of linkList) { degree.set(l.source, (degree.get(l.source) ?? 0) + 1); degree.set(l.target, (degree.get(l.target) ?? 0) + 1); }
for (const n of nodeList) { n.degree = degree.get(n.id) ?? 0; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; }
const frameworks = [...new Set([...endpoints.map((e) => e.framework), ...pages.map((p) => p.framework)])];
const dbKinds = (() => {
  const c = {};
  for (const o of db.objects.values()) { const k = o.inferred ? 'inferred table' : o.kind; c[k] = (c[k] ?? 0) + 1; }
  return Object.entries(c).map(([k, n]) => `${n} ${k}${n > 1 ? (k.endsWith('y') ? '' : 's') : ''}`.replace(/ys$/, 'ies'));
})();
const graph = {
  application: opt.name ?? config.name ?? basename(ROOT),
  generatedAt: new Date().toISOString(),
  generator: 'create3d-graph',
  root: basename(ROOT),
  layers: ['page', 'endpoint', 'method', 'query', 'table'],
  counts: Object.fromEntries(Object.keys(LAYER).map((t) => [t, nodeList.filter((n) => n.type === t).length])),
  detected: { frameworks, database: dbKinds, files: files.length, frontendFiles: feFiles.length, backendFiles: beFiles.length },
  warnings: warnings.slice(0, 300),
  nodes: nodeList,
  links: linkList,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'graph.json'), JSON.stringify(graph, null, 2));
if (!opt.noHtml) writeFileSync(join(OUT, 'index.html'), buildHtml(graph));

const rel = (p) => relative(process.cwd(), p) || '.';
console.log(`create3d-graph: ${graph.application}  (${files.length} files, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
console.log(`  detected: ${frameworks.join(', ') || 'no web frameworks'} | db: ${dbKinds.join(', ') || 'none'}`);
console.log(`  nodes: ${Object.entries(graph.counts).map(([k, v]) => `${k} ${v}`).join(', ')} | links: ${linkList.length}`);
const orphanEndpoints = nodeList.filter((n) => n.type === 'endpoint' && !n.unmatched && !linkList.some((l) => l.source === n.id)).length;
const isolatedPages = nodeList.filter((n) => n.type === 'page' && n.degree === 0).length;
console.log(`  endpoints without downstream: ${orphanEndpoints} | pages without API calls: ${isolatedPages} | client calls with no backend route: ${unmatched.size} | warnings: ${warnings.length}`);
console.log(`  wrote ${rel(join(OUT, 'graph.json'))}${opt.noHtml ? '' : ` and ${rel(join(OUT, 'index.html'))}`}`);
