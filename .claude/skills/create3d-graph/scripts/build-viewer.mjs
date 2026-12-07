#!/usr/bin/env node
// Builds the self-contained 3D viewer (index.html) from a graph.json, after validating it.
// Usage: node build-viewer.mjs <graph.json> [out.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), '..', 'template', 'viewer.html');
const TYPES = ['page', 'endpoint', 'method', 'query', 'table'];

/** Returns a list of problems (empty when the graph is valid). Fills in layer/degree/counts when missing. */
export function validate(graph) {
  const problems = [];
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.links)) return ['graph must have "nodes" and "links" arrays'];
  const ids = new Set();
  for (const n of graph.nodes) {
    if (!n.id) problems.push(`node without id: ${JSON.stringify(n).slice(0, 80)}`);
    if (ids.has(n.id)) problems.push(`duplicate node id: ${n.id}`);
    ids.add(n.id);
    if (!TYPES.includes(n.type)) problems.push(`node ${n.id}: type must be one of ${TYPES.join(', ')}`);
    n.name ??= n.id;
    n.layer ??= TYPES.indexOf(n.type);
  }
  graph.links = graph.links.filter((l) => {
    const ok = ids.has(l.source) && ids.has(l.target);
    if (!ok) problems.push(`link ${l.source} -> ${l.target}: unknown node`);
    l.kind ??= 'calls';
    return ok;
  });
  const degree = new Map();
  for (const l of graph.links) { degree.set(l.source, (degree.get(l.source) ?? 0) + 1); degree.set(l.target, (degree.get(l.target) ?? 0) + 1); }
  for (const n of graph.nodes) n.degree = degree.get(n.id) ?? 0;
  graph.layers ??= TYPES;
  graph.counts = Object.fromEntries(TYPES.map((t) => [t, graph.nodes.filter((n) => n.type === t).length]));
  graph.application ??= 'application';
  graph.generatedAt ??= new Date().toISOString();
  return problems;
}

export function buildHtml(graph) {
  const template = readFileSync(TEMPLATE, 'utf8');
  // inline the data; "</" is escaped so the JSON can never close the <script> element
  const json = JSON.stringify(graph).replace(/<\//g, '<\\/').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return template.replace('/*__GRAPH__*/null', () => json);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, output] = process.argv.slice(2);
  if (!input) { console.error('usage: node build-viewer.mjs <graph.json> [out.html]'); process.exit(1); }
  const graph = JSON.parse(readFileSync(input, 'utf8'));
  const problems = validate(graph);
  for (const p of problems) console.warn('  ! ' + p);
  const out = output ?? join(dirname(resolve(input)), 'index.html');
  writeFileSync(out, buildHtml(graph));
  console.log(`wrote ${out} (${graph.nodes.length} nodes, ${graph.links.length} links${problems.length ? `, ${problems.length} problem(s)` : ''})`);
}
