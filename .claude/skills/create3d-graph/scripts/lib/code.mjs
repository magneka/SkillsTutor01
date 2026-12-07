// Language-agnostic code model: classes/owners, functions (with body ranges), call sites and call resolution.
import { basename, extname, dirname } from 'node:path';
import { matchBracket, lineAt, BRACE_LANGS, JS_LANGS } from './source.mjs';

const KEYWORDS = new Set(`if else for foreach while do switch case catch try finally return throw new delete typeof instanceof sizeof nameof
default using lock fixed checked unchecked await async yield function fun func def class struct interface enum record when match select
with in is as of from import export package namespace super this self base static void var let const val elif except raise lambda
and or not pass print assert go defer chan map range type where get set init constructor require include echo isset unset empty list array
synchronized volatile transient native strictfp throws implements extends sealed override virtual abstract readonly public private protected
internal partial extern unsafe operator implicit explicit params ref out stackalloc goto continue break event delegate`.split(/\s+/));

export const isKeyword = (w) => KEYWORDS.has(w);
// names that can never be a declared function (control flow / operators); ordinary words like get, set, list, delete, select are allowed
const DECL_STOP = new Set(`if else for foreach while do switch case catch try finally return throw new typeof instanceof sizeof nameof default using lock
fixed checked unchecked await yield function fun func def class struct interface enum record when match with in is as of from import export
package namespace super this self base void var let const val elif except raise lambda and or not pass assert go defer chan range where
synchronized throws implements extends sealed override virtual abstract readonly public private protected internal partial extern unsafe
operator implicit explicit params ref out stackalloc goto continue break event delegate require include echo isset unset empty array`.split(/\s+/));
const isDeclStop = (w) => DECL_STOP.has(w);
const GENERIC_METHODS = /^(get|set|list|all|find|findAll|findOne|findById|create|update|delete|remove|save|insert|add|query|fetch|post|put|patch|send|request|then|map|filter|reduce|forEach|toString|execute|run|handle|process|load|read|write|open|close|init|start|stop|call|apply|bind|parse|format|validate|count|exists|first|single|select|where|search)(Async)?$/i;

/** Role of a file/owner in a layered architecture: 1 = API/controller, 2 = service/business, 3 = data access, 0 = unknown. */
export function roleOf(rel, owner = '') {
  const s = `${rel} ${owner}`.toLowerCase();
  if (/repositor|\bdao\b|dao\.|daos?[\/.]|[\/_.]data[\/_.]|\/db\/|persistence|\bstore\b|stores?\/|mapper|queries|gateway|_repo|repo\.|\/repo\//.test(s) || /(Repository|Repo|Dao|Store|Mapper|Queries|Gateway)$/.test(owner)) return 3;
  if (/service|business|domain|usecase|use_case|manager|logic|application|interactor|handler(?!s?\.go)|provider/.test(s) && !/controller/.test(s)) return 2;
  if (/controller|routes?|router|handlers?|endpoints?|resources?|views?\.py|api\/|\bapi\b|server/.test(s)) return 1;
  return 0;
}

// ------------------------------------------------------------------ owners (classes, structs, objects)
export function findOwners(file) {
  const t = file.masked;
  const owners = [];
  if (file.lang === 'py' || file.lang === 'rb') {
    const re = file.lang === 'py' ? /^([ \t]*)class\s+(\w+)\s*(?:\(([^)]*)\))?\s*:/gm : /^([ \t]*)class\s+([\w:]+)(?:\s*<\s*([\w:]+))?/gm;
    for (const m of t.matchAll(re)) {
      const indent = m[1].length;
      const end = file.lang === 'py' ? indentEnd(t, m.index, indent) : rubyEnd(t, m.index, indent);
      owners.push({ name: m[2].split('::').pop(), start: m.index, end, bases: (m[3] ?? '').split(',').map((x) => x.trim().split(/[.:]/).pop()).filter(Boolean) });
    }
    return owners;
  }
  if (!BRACE_LANGS.has(file.lang)) return owners;
  for (const m of t.matchAll(/\b(class|struct|interface|record|object|trait|impl|enum)\s+([A-Za-z_]\w*)/g)) {
    // find the body "{" before any ";" (Kotlin data classes may have no body)
    let k = m.index + m[0].length, depth = 0;
    while (k < t.length) {
      const c = t[k];
      if (c === '(' || c === '<') depth++;
      else if (c === ')' || c === '>') depth--;
      else if (depth <= 0 && (c === '{' || c === ';')) break;
      k++;
    }
    const header = t.slice(m.index + m[0].length, k);
    const bases = [];
    const hm = /(?:\:|extends|implements)\s*([\s\S]*)$/.exec(header.replace(/\([^)]*\)/g, ''));
    if (hm) for (const b of hm[1].split(/,|\bimplements\b|\bextends\b/)) { const nm = b.trim().replace(/<[\s\S]*$/, '').split('.').pop(); if (nm) bases.push(nm); }
    const end = t[k] === '{' ? matchBracket(t, k) : k;
    owners.push({ name: m[2], kind: m[1], start: m.index, bodyStart: k, end: end < 0 ? t.length : end, bases, header });
  }
  if (file.lang === 'go') {
    for (const m of t.matchAll(/\btype\s+([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s+(struct|interface)\s*\{/g)) {
      const k = m.index + m[0].length - 1;
      owners.push({ name: m[1], kind: m[2], start: m.index, bodyStart: k, end: matchBracket(t, k), bases: [] });
    }
  }
  if (JS_LANGS.has(file.lang)) {
    // object-literal "services": export const customerService = { ... }
    for (const m of t.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]{1,80})?=\s*\{/g)) {
      const k = m.index + m[0].length - 1;
      owners.push({ name: m[1], kind: 'object', start: m.index, bodyStart: k, end: matchBracket(t, k), bases: [] });
    }
  }
  return owners.filter((o) => o.end > 0);
}

function indentEnd(t, start, indent) {
  const lines = t.slice(start).split('\n');
  let pos = start + lines[0].length + 1;
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i];
    if (l.trim() && l.match(/^[ \t]*/)[0].length <= indent) return pos - 1;
    pos += l.length + 1;
  }
  return t.length;
}
function rubyEnd(t, start, indent) {
  const re = new RegExp(`^[ \\t]{${indent}}end\\b`, 'm');
  const m = re.exec(t.slice(start + 1));
  return m ? start + 1 + m.index + 3 : t.length;
}

// ------------------------------------------------------------------ functions
export function findFunctions(file) {
  const t = file.masked;
  const fns = [];
  const add = (name, start, bodyStart, bodyEnd, extra = {}) => {
    if (!name || isDeclStop(name) || bodyEnd <= bodyStart) return;
    if (fns.some((f) => f.start === start || f.bodyStart === bodyStart)) return;
    fns.push({ name, start, bodyStart, bodyEnd, ...extra });
  };

  if (file.lang === 'py') {
    for (const m of t.matchAll(/^([ \t]*)(?:async\s+)?def\s+(\w+)\s*\(/gm)) {
      const end = indentEnd(t, m.index, m[1].length);
      add(m[2], m.index, m.index + m[0].length, end, { decoStart: decoratorsStart(t, m.index, '@') });
    }
  } else if (file.lang === 'rb') {
    for (const m of t.matchAll(/^([ \t]*)def\s+(?:self\.)?(\w+[?!=]?)/gm)) add(m[2], m.index, m.index + m[0].length, rubyEnd(t, m.index, m[1].length));
  } else if (BRACE_LANGS.has(file.lang)) {
    if (file.lang === 'go') {
      for (const m of t.matchAll(/^func\s*(?:\(\s*(?:(\w+)\s+)?\*?\s*([A-Za-z_]\w*)(?:\[[^\]]*\])?\s*\))?\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*\(/gm)) {
        const body = bodyAfterParams(t, m.index + m[0].length - 1, file.lang);
        if (body) add(m[3], m.index, body[0], body[1], { owner: m[2] || null, recvVar: m[1] || null });
      }
    } else {
      // keyword-introduced functions (JS function, PHP function, Kotlin fun, Swift func, Rust fn, Python-less)
      for (const m of t.matchAll(/\b(?:function\s*\*?|fun|func|fn)\s+(?:<[^>]*>\s*)?(?:[\w.]+\.)?([A-Za-z_$][\w$]*)\s*(?:<[^>(]*>)?\s*\(/g)) {
        const body = bodyAfterParams(t, m.index + m[0].length - 1, file.lang);
        if (body) add(m[1], m.index, body[0], body[1], { decoStart: decoratorsStart(t, m.index, file.lang === 'php' ? '#' : '@') });
      }
      // methods: Name(...) { ... } / Name(...) => expr;  (C#, Java, TS/JS classes, PHP, Dart, Kotlin handled above)
      for (const m of t.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:<(?:[^<>;{}()]|<[^<>;{}()]*>)*>)?\s*\(/g)) {
        const name = m[1];
        if (isDeclStop(name)) continue;
        const before = t.slice(Math.max(0, m.index - 40), m.index);
        // a declaration is preceded by a type, a modifier, or the start of a statement — never by an operator or a keyword like "if"/"new"
        if (/(?:\b(?:if|while|for|switch|catch|return|new|await|throw|yield|case|in|of|else|do|using|lock|foreach|go|defer|typeof|sizeof|nameof|class|struct|record|interface|enum|object|trait|extends|implements)|[=(!&|+\-\/%^~.<\[:]|=>)\s*$/.test(before)) continue;
        const body = bodyAfterParams(t, m.index + m[0].length - 1, file.lang, true);
        if (body) add(name, lineStartOf(t, m.index), body[0], body[1], { decoStart: decoratorsStart(t, lineStartOf(t, m.index), file.lang === 'php' ? '#' : '@'), nameIndex: m.index });
      }
      if (JS_LANGS.has(file.lang)) {
        // const name = async (..) => ..., name: (..) => ..., name = (..) => ... (class fields), name: function (..) {..}
        const re = /(?:\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;]{1,120})?=|(?<![\w$.])([A-Za-z_$][\w$]*)\s*[:=](?!=))\s*(?:async\s+)?(?:(function)\b\s*\*?\s*[\w$]*\s*\(|(\([^()]*(?:\([^()]*\)[^()]*)*\)|[A-Za-z_$][\w$]*)\s*(?::\s*[^=;{]{1,120})?=>)/g;
        for (const m of t.matchAll(re)) {
          const name = m[1] ?? m[2];
          if (isDeclStop(name)) continue;
          let body;
          if (m[3]) body = bodyAfterParams(t, m.index + m[0].length - 1, file.lang);
          else body = arrowBody(t, m.index + m[0].length);
          if (body) add(name, m.index, body[0], body[1], { arrow: !m[3] });
        }
        // CommonJS: exports.name = (...) => {...} / module.exports.name = function (...) {...}
        for (const m of t.matchAll(/\b(?:module\s*\.\s*)?exports\s*\.\s*([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:(function)\b\s*\*?\s*[\w$]*\s*\(|(?:\([^()]*(?:\([^()]*\)[^()]*)*\)|[A-Za-z_$][\w$]*)\s*=>)/g)) {
          const body = m[2] ? bodyAfterParams(t, m.index + m[0].length - 1, file.lang) : arrowBody(t, m.index + m[0].length);
          if (body) add(m[1], m.index, body[0], body[1], { arrow: !m[2] });
        }
      }
    }
  }
  // owners
  const owners = findOwners(file);
  for (const f of fns) {
    if (!f.owner) {
      const o = owners.filter((x) => x.start < f.start && x.end > f.start && x.kind !== 'enum').sort((a, b) => b.start - a.start)[0];
      f.owner = o?.name ?? null;
    }
    const sig = t.slice(f.start, f.bodyStart);
    f.signature = sig.replace(/\s+/g, ' ').trim().slice(0, 200);
    f.visibility = /\bprivate\b|#\w/.test(sig) || (file.lang === 'py' && /^_[^_]/.test(f.name)) || (file.lang === 'go' && /^[a-z]/.test(f.name)) ? 'private' : 'public';
  }
  // drop functions nested inside other functions of the same file (closures) unless they are object/class members
  return { fns: fns.sort((a, b) => a.start - b.start), owners };
}

function lineStartOf(t, i) { const k = t.lastIndexOf('\n', i - 1); return k + 1; }

function decoratorsStart(t, start, mark) {
  // walk upwards over attribute/annotation/decorator lines ([Http..], @Get.., #[Route..])
  let s = start;
  for (;;) {
    const prevEnd = t.lastIndexOf('\n', s - 1);
    if (prevEnd < 0) break;
    const prevStart = t.lastIndexOf('\n', prevEnd - 1) + 1;
    const line = t.slice(prevStart, prevEnd).trim();
    if (line.startsWith(mark) || line.startsWith('[') || (line === '' && false)) s = prevStart;
    else break;
  }
  return s;
}

/** Given the index of "(" opening the parameter list, returns [bodyStart, bodyEnd] or null. */
function bodyAfterParams(t, parenIdx, lang, strict = false) {
  const close = matchBracket(t, parenIdx);
  if (close < 0) return null;
  let k = close + 1;
  // skip return types, throws, where clauses, base-ctor calls, Go result lists — but never past ";" or a blank line
  const limit = Math.min(t.length, k + 300);
  while (k < limit) {
    const c = t[k];
    if (c === '{') {
      if (strict) {
        // between ")" and "{" only a return type / throws / where / base-ctor call is allowed — not a decorator target, class, or another call
        const between = t.slice(close + 1, k);
        if (/\b(class|interface|function|export|struct|enum|record|def|fun|func)\b|@|\n\s*\n/.test(between)) return null;
        if ([...between.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)].some((x) => !/^(base|this|super)$/.test(x[1]))) return null;
      }
      const e = matchBracket(t, k); return e > 0 ? [k, e + 1] : null;
    }
    if (c === '=' && t[k + 1] === '>') { if (lang === 'cs' || lang === 'java' || lang === 'scala' || lang === 'dart') return exprBody(t, k + 2); return null; }
    if (c === '=' && lang === 'kt' && t[k + 1] !== '=') return exprBody(t, k + 1, true);
    if (c === ';' || c === '}') return null;
    if (c === '(') { const e = matchBracket(t, k); if (e < 0) return null; k = e + 1; continue; }
    if (strict && c === '\n' && /^\s*\n/.test(t.slice(k + 1, k + 3))) return null;
    if (strict && (c === ',' || c === ')' || c === '.') && lang !== 'go') return null;
    k++;
  }
  return null;
}

function exprBody(t, start, newlineEnds = false) {
  let depth = 0;
  for (let k = start; k < t.length; k++) {
    const c = t[k];
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (depth === 0) return [start, k]; depth--; }
    else if (c === ';' && depth === 0) return [start, k + 1];
    else if (newlineEnds && c === '\n' && depth === 0 && !/[=+\-*\/.,(]\s*$/.test(t.slice(start, k)) && !/^\s*[.?:]/.test(t.slice(k + 1, k + 40))) return [start, k];
  }
  return [start, t.length];
}

function arrowBody(t, start) {
  let k = start;
  while (k < t.length && /\s/.test(t[k])) k++;
  if (t[k] === '{') { const e = matchBracket(t, k); return e > 0 ? [k, e + 1] : null; }
  let depth = 0;
  for (let j = k; j < t.length; j++) {
    const c = t[j];
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (depth === 0) return [k, j]; depth--; }
    else if ((c === ';' || c === ',') && depth === 0) return [k, j];
    else if (c === '\n' && depth === 0 && !/(=>|[=+\-*\/?:.,(&|])\s*$/.test(t.slice(k, j)) && !/^\s*[.?:)&|]/.test(t.slice(j + 1, j + 40))) return [k, j];
  }
  return [k, t.length];
}

// ------------------------------------------------------------------ call sites
const CALL_RE = /((?:(?:[\w$]+|\))\s*(?:\?\.|\.|::|->)\s*)*)([\w$]+)\s*(?:<(?:[^<>()]|<[^<>()]*>)*>)?\s*\(/g;

/** Calls in masked[a, b): [{ recv, chain, name, index }]. Also JSX/template component tags. */
export function callsIn(file, a, b) {
  const t = file.masked.slice(a, b);
  const out = [];
  for (const m of t.matchAll(CALL_RE)) {
    const name = m[2];
    if (isDeclStop(name)) continue;
    if (/^[0-9]/.test(name)) continue;
    const chain = m[1].split(/\?\.|\.|::|->/).map((s) => s.trim()).filter(Boolean);
    const recv = chain.length ? chain[chain.length - 1].replace(/^\$/, '') : null;
    out.push({ recv, chain, name, index: a + m.index + m[0].length - 1 });
  }
  if (file.lang === 'rb') for (const m of t.matchAll(/\b([A-Z]\w*)\.(\w+[?!]?)/g)) out.push({ recv: m[1], chain: [m[1]], name: m[2], index: a + m.index });
  return out;
}

/** Component tags (<CustomerList ...>) in the original text of [a, b) — JSX, Vue, Svelte, Angular selectors are handled separately. */
export function tagsIn(file, a, b) {
  const out = [];
  for (const m of file.text.slice(a, b).matchAll(/<([A-Z][\w.]*)[\s/>]/g)) out.push({ recv: null, chain: [], name: m[1].split('.').pop(), index: a + m.index, tag: true });
  return out;
}

// ------------------------------------------------------------------ code index + resolution
export class CodeIndex {
  constructor() {
    this.fns = [];
    this.byName = new Map();
    this.ownerFiles = new Map(); // owner -> Set(file)
    this.ownerText = new Map(); // owner -> concatenated masked declaration text (class bodies, struct bodies)
    this.impls = new Map(); // interface/base -> Set(implementing owner)
    this.ownerBases = new Map();
  }

  addFile(file, side) {
    const { fns, owners } = findFunctions(file);
    file.owners = owners;
    for (const o of owners) {
      if (!this.ownerFiles.has(o.name)) this.ownerFiles.set(o.name, new Set());
      this.ownerFiles.get(o.name).add(file);
      const header = file.masked.slice(o.start, (o.bodyStart ?? o.start) + 1);
      const body = file.masked.slice(o.bodyStart ?? o.start, o.end);
      // keep field/ctor declarations only (drop method bodies) to keep lookups precise
      this.ownerText.set(o.name, (this.ownerText.get(o.name) ?? '') + '\n' + header + '\n' + stripBodies(body));
      for (const b of o.bases) {
        if (!this.impls.has(b)) this.impls.set(b, new Set());
        this.impls.get(b).add(o.name);
      }
      this.ownerBases.set(o.name, o.bases);
    }
    for (const f of fns) {
      const fn = {
        ...f, file, side, lang: file.lang, line: lineAt(file, f.nameIndex ?? f.start),
        id: `${file.rel}#${f.owner ? f.owner + '.' : ''}${f.name}@${lineAt(file, f.nameIndex ?? f.start)}`,
        qname: `${f.owner ?? moduleName(file)}.${f.name}`,
        role: roleOf(file.rel, f.owner ?? ''),
      };
      this.fns.push(fn);
      if (!this.byName.has(f.name)) this.byName.set(f.name, []);
      this.byName.get(f.name).push(fn);
    }
    // Go: methods whose receiver type is declared elsewhere still map to that owner
    for (const fn of this.fns) if (fn.file === file && fn.owner && !this.ownerFiles.has(fn.owner)) this.ownerFiles.set(fn.owner, new Set([file]));
  }

  /** Types a receiver variable may have, looked up in the owner's declarations and then the caller's file. */
  declaredTypes(recv, caller) {
    if (!recv || !/^[\w$.]+$/.test(recv)) return [];
    const r = recv.replace(/^[_$]+/, '').replace(/^this\.|^self\./, '');
    const esc = r.replace(/[$]/g, '\\$');
    const texts = [];
    if (caller.owner && this.ownerText.has(caller.owner)) texts.push(this.ownerText.get(caller.owner));
    texts.push(caller.file.masked.slice(caller.bodyStart, caller.bodyEnd));
    texts.push(caller.file.masked.slice(Math.max(0, caller.start - 400), caller.bodyStart)); // parameters
    texts.push(caller.file.masked);
    const types = [];
    const pats = [
      new RegExp(`(?:^|[^\\w$.])(?:this\\.|self\\.|\\$this->)?[_$]?${esc}\\??\\s*:\\s*(?:readonly\\s+)?(?:[a-z]\\w*\\.)?([A-Z][\\w]*)(<[^<>\\n]*>)?`, 'g'),
      new RegExp(`(?:^|[^\\w$.])[_$]?${esc}[ \\t]+\\*?(?:\\[\\])?(?:[a-z]\\w*\\.)?([A-Z][\\w]*)(\\[[^\\]]*\\])?`, 'g'),
      new RegExp(`\\b([A-Z][\\w]*)(<[^<>\\n]*(?:<[^<>\\n]*>)?[^<>\\n]*>)?\\??[ \\t]+[_$]?${esc}\\b`, 'g'),
      new RegExp(`(?:^|[^\\w$.])(?:this\\.|self\\.|\\$this->|@)?[_$]?${esc}\\s*(?::=|=)\\s*(?:new\\s+|&)?(?:[a-z]\\w*\\.)*([A-Z][\\w]*)(<[^<>\\n]*>)?\\s*[({]`, 'g'),
      new RegExp(`(?:^|[^\\w$.])[_$]?${esc}\\s*(?::[^=]+)?=\\s*inject\\(\\s*([A-Z][\\w]*)`, 'g'),
    ];
    for (const txt of texts) {
      for (const re of pats) for (const m of txt.matchAll(re)) {
        let ty = m[1];
        if (/^New[A-Z]/.test(ty) && !this.ownerFiles.has(ty)) ty = ty.slice(3);
        types.push({ type: ty, generic: m[2] ? m[2].replace(/^[<\[]|[>\]]$/g, '') : null });
      }
      if (types.some((x) => this.ownerFiles.has(x.type) || /Repository|Repo/.test(x.type))) break;
    }
    return types;
  }

  /** Resolves a call made inside `caller` to candidate functions. */
  resolve(call, caller) {
    let cands = (this.byName.get(call.name) ?? []).filter((f) => f !== caller && f.side === caller.side);
    if (!cands.length) return [];
    const recv = call.recv;
    if (recv === ')') return cands.length === 1 && call.name.length >= 6 && !GENERIC_METHODS.test(call.name) ? cands : []; // result of another call
    if (!recv || recv === 'this' || recv === 'self' || recv === 'base' || recv === 'super' || recv === 'static' || recv === 'parent' || (caller.recvVar && recv === caller.recvVar)) {
      const same = cands.filter((f) => f.owner && f.owner === caller.owner);
      if (same.length) return same;
      if (recv && recv !== 'this' && recv !== 'self' && !(caller.recvVar && recv === caller.recvVar)) return [];
      if (recv === 'base' || recv === 'super' || recv === 'parent') {
        const bases = this.ownerBases.get(caller.owner) ?? [];
        return cands.filter((f) => bases.includes(f.owner));
      }
      // a bare call reaches the caller's own class (above), its base classes, or a free function — never another class's method
      const bases = this.ownerBases.get(caller.owner) ?? [];
      const inherited = cands.filter((f) => f.owner && bases.includes(f.owner));
      if (inherited.length) return inherited;
      cands = cands.filter((f) => !f.owner);
      if (!cands.length) return [];
      const sameFile = cands.filter((f) => f.file === caller.file);
      if (sameFile.length) return sameFile;
      const imported = this.importResolver?.(caller.file, call.name);
      if (imported) { const hit = cands.filter((f) => f.file.path === imported); if (hit.length) return hit; }
      const sameDir = cands.filter((f) => dirname(f.file.path) === dirname(caller.file.path) && !f.owner);
      if (sameDir.length) return sameDir;
      const free = cands.filter((f) => !f.owner || f.owner === moduleName(f.file));
      return free.length === 1 ? free : [];
    }
    // static call on a type name
    if (/^[A-Z]/.test(recv) && this.ownerFiles.has(recv)) return this.byOwner(cands, [recv]);
    // receiver names an object/class directly (customersApi.list(), CustomerService.find())
    if (this.ownerFiles.has(recv)) { const own = this.byOwner(cands, [recv]); if (own.length) return own; }
    // receiver is an imported module (require / import * as x / default-exported object)
    const modPath = this.importResolver?.(caller.file, recv);
    if (modPath) { const hit = cands.filter((f) => f.file.path === modPath); if (hit.length) return hit; }
    // package / module qualified call: data.NewStore(), repo_module.get_x()
    const pkgHits = cands.filter((f) => !f.owner).filter((f) => recv === basename(dirname(f.file.path)) || recv === moduleName(f.file));
    if (pkgHits.length) return pkgHits;
    cands = cands.filter((f) => f.owner);
    if (!cands.length) return [];
    const types = this.declaredTypes(recv, caller).map((x) => x.type);
    const known = types.filter((ty) => this.ownerFiles.has(ty) || this.impls.has(ty));
    if (known.length) return this.byOwner(cands, known); // the receiver's type is known: never guess beyond it
    // fuzzy: receiver name ~ owner name, preferring the next layer down
    const stem = normalizeName(recv);
    // a lone candidate is only trusted for distinctive names (never for get/list/create/... on an unknown receiver)
    const distinctive = call.name.length >= 6 && !GENERIC_METHODS.test(call.name);
    if (stem.length < 3) return cands.length === 1 && distinctive ? cands : [];
    const scored = cands.map((f) => ({ f, s: f.owner ? similarity(stem, normalizeName(f.owner)) : 0 })).filter((x) => x.s > 0);
    if (!scored.length) return cands.length === 1 && distinctive ? cands : [];
    const best = Math.max(...scored.map((x) => x.s));
    let top = scored.filter((x) => x.s === best).map((x) => x.f);
    if (top.length > 1) {
      const below = top.filter((f) => f.role > caller.role);
      if (below.length) { const minRole = Math.min(...below.map((f) => f.role)); top = below.filter((f) => f.role === minRole); }
    }
    return top;
  }

  byOwner(cands, owners) {
    const set = new Set(owners);
    for (const o of owners) for (const impl of this.impls.get(o) ?? []) set.add(impl);
    return cands.filter((f) => set.has(f.owner));
  }
}

function stripBodies(text) {
  // removes nested { ... } blocks deeper than the first level so only member declarations remain
  let out = '', depth = 0;
  for (const c of text) {
    if (c === '{') { depth++; if (depth <= 1) out += c; continue; }
    if (c === '}') { if (depth <= 1) out += c; depth--; continue; }
    if (depth <= 1) out += c;
  }
  return out;
}

export function moduleName(file) { return basename(file.rel, extname(file.rel)); }

export function normalizeName(s) {
  return s.replace(/^[_$]+/, '').replace(/^(m|s)(?=[A-Z])/, '').toLowerCase().replace(/[^a-z0-9]/g, '')
    .replace(/(repository|repo|service|svc|srv|dao|store|controller|manager|client|api|handler|provider|gateway)$/, '')
    .replace(/(ies)$/, 'y').replace(/(sses|xes|ches|shes)$/, (x) => x.slice(0, -2)).replace(/s$/, '');
}
function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 3;
  if (b.startsWith(a) || a.startsWith(b)) return 2;
  if (b.includes(a) || a.includes(b)) return 1;
  return 0;
}
