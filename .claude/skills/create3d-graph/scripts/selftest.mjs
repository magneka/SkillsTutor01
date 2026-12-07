#!/usr/bin/env node
// Runs the extractor on every fixture in tests/fixtures/* and compares the graph with the fixture's expected.json.
// Usage: node selftest.mjs [fixtureName...] [--verbose]
import { readdirSync, readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normPath } from './lib/backend.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIX = join(HERE, '..', 'tests', 'fixtures');
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const only = args.filter((a) => !a.startsWith('--'));
const ep = (s) => { const [v, ...p] = s.trim().split(/\s+/); return `${v.toUpperCase()} ${normPath(p.join(' '))}`; };
const pg = (s) => normPath(s);

function score(name, expected, actual) {
  const E = new Set(expected), A = new Set(actual);
  const hit = [...E].filter((x) => A.has(x));
  const missing = [...E].filter((x) => !A.has(x));
  const extra = [...A].filter((x) => !E.has(x));
  return { name, recall: E.size ? hit.length / E.size : 1, precision: A.size ? hit.length / A.size : E.size ? 0 : 1, missing, extra, n: E.size };
}

let totalE = 0, totalHit = 0, totalA = 0;
const fixtures = existsSync(FIX) ? readdirSync(FIX).filter((d) => existsSync(join(FIX, d, 'expected.json'))) : [];
if (!fixtures.length) { console.log('no fixtures found in tests/fixtures'); process.exit(0); }
for (const fx of fixtures) {
  if (only.length && !only.includes(fx)) continue;
  const out = mkdtempSync(join(tmpdir(), 'g3d-'));
  try { execFileSync(process.execPath, [join(HERE, 'extract.mjs'), join(FIX, fx), '--out', out, '--no-html'], { stdio: verbose ? 'inherit' : 'pipe' }); }
  catch (e) { console.log(`✗ ${fx}: extractor crashed\n${e.stderr?.toString() ?? e.message}`); continue; }
  const g = JSON.parse(readFileSync(join(out, 'graph.json'), 'utf8'));
  const x = JSON.parse(readFileSync(join(FIX, fx, 'expected.json'), 'utf8'));
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const outLinks = new Map();
  for (const l of g.links) { if (!outLinks.has(l.source)) outLinks.set(l.source, []); outLinks.get(l.source).push(l); }
  const epName = (n) => `${n.verb} ${normPath(n.path)}`;
  const tablesFrom = (id) => {
    const seen = new Set([id]), tables = new Set(), stack = [id];
    while (stack.length) { const c = stack.pop(); for (const l of outLinks.get(c) ?? []) { if (l.kind === 'foreign-key') continue; const t = byId.get(l.target); if (t.type === 'table') tables.add(t.name.toLowerCase()); if (!seen.has(l.target)) { seen.add(l.target); stack.push(l.target); } } }
    return [...tables];
  };
  const pagesA = g.nodes.filter((n) => n.type === 'page');
  const epsA = g.nodes.filter((n) => n.type === 'endpoint' && !n.unmatched);
  const rows = [];
  rows.push(score('pages', (x.pages ?? []).map(pg), pagesA.map((n) => pg(n.path))));
  rows.push(score('endpoints', (x.endpoints ?? []).map(ep), epsA.map(epName)));
  const pcE = [], pcA = [];
  for (const [p, list] of Object.entries(x.pageCalls ?? {})) for (const e of list) pcE.push(`${pg(p)} -> ${ep(e)}`);
  for (const p of pagesA) for (const l of outLinks.get(p.id) ?? []) { const t = byId.get(l.target); if (t.type === 'endpoint') pcA.push(`${pg(p.path)} -> ${t.unmatched ? '?' + t.name : epName(t)}`); }
  rows.push(score('page→endpoint', pcE, pcA));
  rows.push(score('tables', (x.tables ?? []).map((t) => t.toLowerCase()), g.nodes.filter((n) => n.type === 'table').map((n) => n.name.toLowerCase())));
  const fkA = g.links.filter((l) => l.kind === 'foreign-key').map((l) => `${byId.get(l.source).name.toLowerCase()} -> ${byId.get(l.target).name.toLowerCase()}`);
  rows.push(score('foreign keys', (x.foreignKeys ?? []).map(([a, b]) => `${a.toLowerCase()} -> ${b.toLowerCase()}`), fkA));
  const etE = [], etA = [];
  for (const [e, ts] of Object.entries(x.endpointTables ?? {})) for (const t of ts) etE.push(`${ep(e)} -> ${t.toLowerCase()}`);
  for (const n of epsA) for (const t of tablesFrom(n.id)) etA.push(`${epName(n)} -> ${t}`);
  rows.push(score('endpoint→table', etE, etA));

  console.log(`\n${fx}  (${g.detected.frameworks.join(', ')} | db: ${g.detected.database.join(', ')})`);
  for (const r of rows) {
    totalE += r.n; totalHit += Math.round(r.recall * r.n); totalA += r.n ? Math.round(r.recall * r.n / (r.precision || 1)) : 0;
    const ok = r.recall === 1 && r.precision === 1 ? '✓' : r.recall >= 0.8 ? '~' : '✗';
    console.log(`  ${ok} ${r.name.padEnd(15)} recall ${(r.recall * 100).toFixed(0).padStart(3)}%  precision ${(r.precision * 100).toFixed(0).padStart(3)}%  (${r.n} expected)`);
    if (r.missing.length) console.log(`      missing: ${r.missing.slice(0, 12).join(' | ')}${r.missing.length > 12 ? ' …' : ''}`);
    if (r.extra.length) console.log(`      extra:   ${r.extra.slice(0, 12).join(' | ')}${r.extra.length > 12 ? ' …' : ''}`);
  }
  if (g.warnings.length && verbose) console.log('  warnings:\n    ' + g.warnings.join('\n    '));
}
console.log(`\noverall recall ${(100 * totalHit / Math.max(1, totalE)).toFixed(1)}% over ${totalE} expected facts`);
