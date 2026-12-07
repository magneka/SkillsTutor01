// Source loading: file walking, language detection, a string/comment-aware tokenizer, line numbers and JS/TS import resolution.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve, relative, sep } from 'node:path';

export const SKIP_DIRS = new Set([
  'node_modules', '.git', '.hg', '.svn', 'bin', 'obj', 'dist', 'build', 'out', 'target', 'vendor', '.venv', 'venv', 'env',
  '__pycache__', '.mypy_cache', '.pytest_cache', 'coverage', '.next', '.nuxt', '.svelte-kit', '.angular', '.turbo', '.cache',
  '.idea', '.vs', '.vscode', '.gradle', 'Pods', 'storage', 'tmp', 'log', 'logs', 'public', 'static', 'assets', 'wwwroot',
  'graph3d', '.devcontainer', '.claude', 'migrations-backup',
]);

const LANG_BY_EXT = {
  '.cs': 'cs', '.java': 'java', '.kt': 'kt', '.kts': 'kt', '.scala': 'scala', '.go': 'go', '.php': 'php', '.py': 'py', '.rb': 'rb',
  '.js': 'js', '.jsx': 'js', '.mjs': 'js', '.cjs': 'js', '.ts': 'ts', '.tsx': 'ts', '.mts': 'ts', '.cts': 'ts',
  '.vue': 'vue', '.svelte': 'svelte', '.sql': 'sql', '.prisma': 'prisma', '.swift': 'swift', '.dart': 'dart', '.rs': 'rs',
};
export const BRACE_LANGS = new Set(['cs', 'java', 'kt', 'scala', 'go', 'php', 'js', 'ts', 'vue', 'svelte', 'swift', 'dart', 'rs']);
export const JS_LANGS = new Set(['js', 'ts', 'vue', 'svelte']);

const TEST_RE = /(^|[\/\\])(tests?|__tests__|spec|specs|e2e|cypress|playwright|fixtures?|testdata|mocks?|__mocks__|stories)([\/\\]|$)|\.(test|spec|stories|e2e|cy)\.[a-z]+$|_test\.go$|Tests?\.(cs|java|kt)$|^test_.*\.py$|_spec\.rb$|\.d\.ts$|\.min\.js$/i;

export function walk(root, { exclude = [], maxBytes = 1_500_000 } = {}) {
  const files = [];
  const ex = exclude.map((e) => (e instanceof RegExp ? e : new RegExp(e)));
  const rec = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = join(dir, e.name);
      const rel = relative(root, p);
      if (ex.some((r) => r.test(rel))) continue;
      if (e.isDirectory()) {
        if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
        rec(p);
      } else if (e.isFile()) {
        const lang = LANG_BY_EXT[extname(e.name).toLowerCase()];
        if (!lang) continue;
        if (TEST_RE.test(rel) || TEST_RE.test(e.name)) continue;
        if (statSync(p).size > maxBytes) continue;
        files.push({ path: p, rel: rel.split(sep).join('/'), lang });
      }
    }
  };
  rec(root);
  return files;
}

export function loadFile(f) {
  const text = readFileSync(f.path, 'utf8');
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) lineStarts.push(i + 1);
  let tok;
  if (f.lang === 'vue' || f.lang === 'svelte') tok = tokenizeSfc(text);
  else tok = tokenize(text, f.lang);
  return { ...f, text, masked: tok.masked, strings: tok.strings, lineStarts };
}

export function lineAt(file, index) {
  let lo = 0, hi = file.lineStarts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (file.lineStarts[mid] <= index) lo = mid; else hi = mid - 1; }
  return lo + 1;
}

const blank = (s) => s.replace(/[^\n]/g, ' ');

/** Vue / Svelte single-file components: tokenize the <script> blocks as TS, blank out the rest (the template is scanned separately). */
function tokenizeSfc(text) {
  let masked = blank(text);
  const strings = [];
  for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    const start = m.index + m[0].indexOf('>') + 1;
    const inner = tokenize(m[1], 'ts');
    masked = masked.slice(0, start) + inner.masked + masked.slice(start + inner.masked.length);
    for (const s of inner.strings) strings.push({ start: s.start + start, end: s.end + start, value: s.value });
  }
  return { masked, strings };
}

/**
 * Returns { masked, strings }: masked has the same length as text, with comment text and string contents replaced by spaces
 * (quotes kept, newlines kept), so structure can be parsed with regexes. strings holds every literal with its raw contents.
 */
export function tokenize(text, lang) {
  const out = text.split('');
  const strings = [];
  const n = text.length;
  const hashComments = lang === 'py' || lang === 'rb' || lang === 'php';
  const slashComments = lang !== 'py' && lang !== 'rb' && lang !== 'sql' && lang !== 'prisma';
  const isJs = JS_LANGS.has(lang);
  const blankRange = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  const addString = (contentStart, contentEnd) => {
    strings.push({ start: contentStart, end: contentEnd, value: text.slice(contentStart, contentEnd) });
    blankRange(contentStart, contentEnd);
  };
  const prevSignificant = (i) => { let k = i - 1; while (k >= 0 && /\s/.test(text[k])) k--; return k >= 0 ? text[k] : ''; };
  const prevWord = (i) => { const m = /([A-Za-z_]+)\s*$/.exec(text.slice(Math.max(0, i - 12), i)); return m ? m[1] : ''; };

  // Scans a simple quoted string starting at the opening quote; returns index after the closing quote.
  const scanQuoted = (i, q, { escapes = true, doubled = false, multiline = true } = {}) => {
    let k = i + 1;
    while (k < n) {
      const c = text[k];
      if (escapes && c === '\\') { k += 2; continue; }
      if (c === q) { if (doubled && text[k + 1] === q) { k += 2; continue; } break; }
      if (c === '\n' && !multiline) break;
      k++;
    }
    addString(i + 1, Math.min(k, n));
    return k + 1;
  };
  const scanTemplate = (i) => { // JS template literal with ${ } nesting
    let k = i + 1, segStart = k;
    while (k < n) {
      const c = text[k];
      if (c === '\\') { k += 2; continue; }
      if (c === '`') break;
      if (c === '$' && text[k + 1] === '{') {
        let depth = 1; k += 2;
        while (k < n && depth > 0) {
          const d = text[k];
          if (d === '{') depth++;
          else if (d === '}') depth--;
          else if (d === '`') { k = scanTemplate(k); continue; }
          else if (d === '"' || d === "'") { k = scanQuoted(k, d, { multiline: false }); continue; }
          k++;
        }
        continue;
      }
      k++;
    }
    // Store the whole template as one string (keeps "${x}" markers for URL normalisation).
    strings.push({ start: segStart, end: Math.min(k, n), value: text.slice(segStart, Math.min(k, n)) });
    blankRange(segStart, Math.min(k, n));
    return k + 1;
  };

  let i = 0;
  while (i < n) {
    const c = text[i], c2 = text[i + 1];
    // comments
    if (slashComments && c === '/' && c2 === '/') { const e = text.indexOf('\n', i); const end = e < 0 ? n : e; blankRange(i, end); i = end; continue; }
    if ((slashComments || lang === 'sql') && c === '/' && c2 === '*') { const e = text.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2; blankRange(i, end); i = end; continue; }
    if (lang === 'sql' && c === '-' && c2 === '-') { const e = text.indexOf('\n', i); const end = e < 0 ? n : e; blankRange(i, end); i = end; continue; }
    if (hashComments && c === '#' && !(lang === 'php' && c2 === '[') && !(lang === 'rb' && c2 === '{')) { const e = text.indexOf('\n', i); const end = e < 0 ? n : e; blankRange(i, end); i = end; continue; }
    if (lang === 'prisma' && c === '/' && c2 === '/') { const e = text.indexOf('\n', i); const end = e < 0 ? n : e; blankRange(i, end); i = end; continue; }
    if (lang === 'sql') { if (c === "'") { i = scanQuoted(i, "'", { escapes: false, doubled: true }); continue; } i++; continue; }

    // python strings with prefixes and triple quotes
    if (lang === 'py' && (c === '"' || c === "'")) {
      if (text.startsWith(c.repeat(3), i)) { const e = text.indexOf(c.repeat(3), i + 3); const end = e < 0 ? n : e; addString(i + 3, end); i = end + 3; continue; }
      i = scanQuoted(i, c, { multiline: false }); continue;
    }
    // C# raw / verbatim / interpolated strings, Java/Kotlin text blocks
    if ((lang === 'cs' || lang === 'java' || lang === 'kt' || lang === 'scala' || lang === 'swift') && c === '"' && text.startsWith('"""', i)) {
      let q = 3; while (text[i + q] === '"') q++;
      const close = '"'.repeat(q); const e = text.indexOf(close, i + q); const end = e < 0 ? n : e; addString(i + q, end); i = end + q; continue;
    }
    if (lang === 'cs' && (c === '@' || c === '$') && (c2 === '"' || ((c2 === '@' || c2 === '$') && text[i + 2] === '"'))) {
      const qi = c2 === '"' ? i + 1 : i + 2;
      const verbatim = text.slice(i, qi).includes('@');
      if (text.startsWith('"""', qi)) { i = qi; continue; }
      i = scanQuoted(qi, '"', { escapes: !verbatim, doubled: verbatim }); continue;
    }
    if (c === '`') {
      if (isJs) { i = scanTemplate(i); continue; }
      if (lang === 'go' || lang === 'kt') { const e = text.indexOf('`', i + 1); const end = e < 0 ? n : e; addString(i + 1, end); i = end + 1; continue; }
    }
    if (c === '"' || c === "'") {
      if (isJs) {
        // JSX text like "Don't" must not start a string: only treat a quote as a string start in an expression position.
        const p = prevSignificant(i);
        const w = prevWord(i);
        const exprPos = p === '' || '([{,=:;?!&|+-*%<>~^'.includes(p) || ['return', 'case', 'in', 'of', 'typeof', 'from', 'import', 'export', 'await', 'yield', 'else', 'default'].includes(w);
        if (!exprPos || (p === '>' && !/=>\s*$/.test(text.slice(Math.max(0, i - 4), i)) && c === "'")) { i++; continue; }
      }
      if (lang === 'rs' && c === "'") { i++; continue; } // lifetimes
      i = scanQuoted(i, c, { multiline: lang === 'php' || lang === 'rb' }); continue;
    }
    i++;
  }
  return { masked: out.join(''), strings };
}

/** Index of the bracket matching the one at openIdx (in masked text), or -1. */
export function matchBracket(masked, openIdx) {
  const open = masked[openIdx];
  const close = { '{': '}', '(': ')', '[': ']' }[open];
  let depth = 0;
  for (let k = openIdx; k < masked.length; k++) {
    const c = masked[k];
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return k; }
  }
  return -1;
}

/** Strings whose start lies in [a, b). */
export const stringsIn = (file, a, b) => file.strings.filter((s) => s.start >= a && s.start < b);

// ------------------------------------------------------------------ JS/TS import resolution
const JS_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.vue', '.svelte'];

export function loadAliases(root) {
  // tsconfig / jsconfig "paths" in any package of the project, plus common conventions.
  const aliases = [];
  const visit = (dir, depth) => {
    if (depth > 3) return;
    for (const cfg of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) {
      const p = join(dir, cfg);
      if (!existsSync(p)) continue;
      try {
        const json = JSON.parse(readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[^:"])\/\/.*$/gm, '$1').replace(/,\s*([}\]])/g, '$1'));
        const base = resolve(dir, json.compilerOptions?.baseUrl ?? '.');
        for (const [k, v] of Object.entries(json.compilerOptions?.paths ?? {})) {
          aliases.push({ prefix: k.replace(/\*$/, ''), target: resolve(base, String(v[0]).replace(/\*$/, '')) });
        }
      } catch { /* ignore malformed config */ }
    }
    if (existsSync(join(dir, 'package.json')) && existsSync(join(dir, 'src'))) {
      aliases.push({ prefix: '@/', target: join(dir, 'src') + sep }, { prefix: '~/', target: join(dir, 'src') + sep }, { prefix: '$lib/', target: join(dir, 'src', 'lib') + sep });
    }
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { /* */ }
    for (const e of entries) if (e.isDirectory() && !SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) visit(join(dir, e.name), depth + 1);
  };
  visit(root, 0);
  return aliases;
}

export function resolveImport(fromFile, spec, aliases, known) {
  let base;
  if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec);
  else {
    const a = aliases.find((x) => spec.startsWith(x.prefix));
    if (!a) return null;
    base = resolve(a.target, spec.slice(a.prefix.length));
  }
  const tries = [base, ...JS_EXTS.map((e) => base + e), ...JS_EXTS.map((e) => join(base, 'index' + e))];
  return tries.find((t) => known.has(t)) ?? null;
}

/** Returns [{ names: [localName...], spec, index }] for import/require statements in a JS/TS file. */
export function parseImports(file) {
  const out = [];
  const t = file.masked; // specs are strings: read them from file.strings by position
  const specAt = (idx) => file.strings.find((s) => s.start >= idx && s.start <= idx + 400);
  for (const m of t.matchAll(/\bimport\s+(type\s+)?([\w$]+)?\s*,?\s*(?:\{([^}]*)\})?\s*(?:\*\s+as\s+([\w$]+))?\s*from\s*["'`]/g)) {
    const s = specAt(m.index + m[0].length - 1); if (!s) continue;
    const names = [m[2], m[4], ...(m[3] ?? '').split(',').map((x) => x.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, ''))].filter(Boolean);
    out.push({ names, spec: s.value, index: m.index });
  }
  for (const m of t.matchAll(/\b(?:const|let|var)\s+(?:([\w$]+)|\{([^}]*)\})\s*=\s*require\(\s*["'`]/g)) {
    const s = specAt(m.index + m[0].length - 1); if (!s) continue;
    out.push({ names: [m[1], ...(m[2] ?? '').split(',').map((x) => x.trim().split(':').pop().trim())].filter(Boolean), spec: s.value, index: m.index });
  }
  for (const m of t.matchAll(/\bimport\(\s*["'`]/g)) {
    const s = specAt(m.index + m[0].length - 1); if (!s) continue;
    out.push({ names: [], spec: s.value, index: m.index, dynamic: true });
  }
  for (const m of t.matchAll(/\bexport\s+(?:\*|\{[^}]*\})\s*from\s*["'`]/g)) {
    const s = specAt(m.index + m[0].length - 1); if (!s) continue;
    out.push({ names: [], spec: s.value, index: m.index, reexport: true });
  }
  return out;
}
