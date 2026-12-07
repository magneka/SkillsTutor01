// Database objects (SQL DDL, Prisma, ORM entities, migrations) and detection of DB access inside functions.
import { lineAt, stringsIn, matchBracket } from './source.mjs';

const SQL_WORDS = new Set(`select from where join inner left right outer full cross on and or not null is in exists as set values into update insert delete
order by group having limit offset union all distinct case when then else end like between returning with lateral dual table tables
using merge replace ignore only for share nowait skip locked recursive key primary foreign references default constraint index unique
current_timestamp now true false asc desc count sum min max avg coalesce if select_`.split(/\s+/));

export const normTable = (s) => s.replace(/[`"\[\]]/g, '').split('.').pop().trim().toLowerCase();
const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z])([A-Z][a-z])/g, '$1_$2').toLowerCase();
const plural = (s) => (/(s|x|z|ch|sh)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : s + 's');
const lcfirst = (s) => s[0].toLowerCase() + s.slice(1);

export class Database {
  constructor() {
    this.objects = new Map(); // normalized name -> { name, kind, file, line, columns, body }
    this.fks = []; // { from, to, label }
    this.uses = []; // { from (routine/view/trigger), to (table), op }
    this.entities = new Map(); // entity/class/var name -> { table, file, line, dbSet? }
    this.dbSets = new Map(); // EF DbSet property name -> entity
    this.repoEntity = new Map(); // Spring Data / typed repository type -> entity
    this.pendingFks = []; // { fromEntityOrTable, toEntityOrTable, label }
    this.sqlConsts = new Map(); // const name -> sql text
    this.relations = new Map(); // entity -> Map(field -> related entity)  (Prisma, Eloquent, Django)
    this.ownerModel = new Map(); // view class -> model entity (DRF/Django class-based views)
    this.repoQueries = new Map(); // 'Repo.method' -> SQL from @Query annotations (Spring Data)
  }

  addObject(name, kind, file, line, extra = {}) {
    const key = normTable(name);
    if (!key || SQL_WORDS.has(key)) return null;
    const existing = this.objects.get(key);
    if (existing && existing.kind !== 'inferred') { Object.assign(existing, { columns: existing.columns ?? extra.columns }); return existing; }
    const o = { name: name.replace(/[`"\[\]]/g, '').split('.').pop(), kind, file: file?.rel ?? null, line, ...extra };
    this.objects.set(key, o);
    return o;
  }
  has(name) { return this.objects.has(normTable(name)); }
  get routines() { return [...this.objects.values()].filter((o) => o.kind === 'procedure' || o.kind === 'function'); }

  // ---------------------------------------------------------------- SQL files
  parseSql(file) {
    const t = file.masked; // comments + string literals blanked
    const nameRe = String.raw`((?:[\`"\[]?[\w$]+[\`"\]]?\s*\.\s*)?[\`"\[]?[\w$]+[\`"\]]?)`;
    const createRe = new RegExp(String.raw`\bCREATE\s+(?:OR\s+(?:REPLACE|ALTER)\s+)?(?:DEFINER\s*=\s*\S+\s+)?(?:SQL\s+SECURITY\s+\w+\s+)?(?:(?:GLOBAL|LOCAL)\s+)?(?:TEMP(?:ORARY)?\s+|UNLOGGED\s+|VIRTUAL\s+)?(TABLE|VIEW|MATERIALIZED\s+VIEW|PROCEDURE|PROC|FUNCTION|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?${nameRe}`, 'gi');
    const creates = [...t.matchAll(createRe)];
    creates.forEach((m, i) => {
      let kind = m[1].toLowerCase().replace(/\s+/g, ' ');
      if (kind === 'proc') kind = 'procedure';
      if (kind === 'materialized view') kind = 'view';
      const end = i + 1 < creates.length ? creates[i + 1].index : t.length;
      const stmt = t.slice(m.index, end);
      const line = lineAt(file, m.index);
      if (kind === 'table') {
        const open = stmt.indexOf('(');
        const body = open >= 0 ? stmt.slice(open + 1) : '';
        const columns = [...body.matchAll(/(?:^|,)\s*[`"\[]?([\w$]+)[`"\]]?\s+([A-Za-z]+(?:\s*\([\d,\s]+\))?)/g)]
          .filter((c) => !/^(primary|unique|key|constraint|index|foreign|check|fulltext|spatial)$/i.test(c[1]))
          .map((c) => `${c[1]} ${c[2].replace(/\s+/g, '')}`);
        const o = this.addObject(m[2], 'table', file, line, { columns });
        if (!o) return;
        for (const fk of body.matchAll(/(?:CONSTRAINT\s+[`"\[]?(\w+)[`"\]]?\s+)?(?:FOREIGN\s+KEY\s*\(([^)]*)\)\s*)?REFERENCES\s+([`"\[]?[\w$.]+[`"\]]?)\s*(?:\(([^)]*)\))?(?:\s+ON\s+DELETE\s+(CASCADE|RESTRICT|SET\s+NULL|NO\s+ACTION))?/gi)) {
          let col = fk[2];
          if (!col) { const before = body.slice(0, fk.index); const cm = /[`"\[]?([\w$]+)[`"\]]?\s+[^,]*$/.exec(before); col = cm?.[1]; }
          this.fks.push({ from: normTable(m[2]), to: normTable(fk[3]), label: `${fk[1] ? fk[1] + ': ' : ''}${(col ?? '').replace(/[`"\[\]\s]/g, '')} → ${normTable(fk[3])}${fk[4] ? '.' + fk[4].replace(/[`"\[\]\s]/g, '') : ''}${fk[5] ? ` (ON DELETE ${fk[5].toUpperCase()})` : ''}` });
        }
      } else {
        const o = this.addObject(m[2], kind, file, line, { body: file.text.slice(m.index, Math.min(end, m.index + 4000)).trim() });
        if (!o) return;
        if (kind === 'trigger') { const on = /\bON\s+([`"\[]?[\w$.]+[`"\]]?)/i.exec(stmt); if (on) this.uses.push({ from: normTable(m[2]), to: normTable(on[1]), op: 'trigger', deferred: true }); }
        this.uses.push({ from: normTable(m[2]), sql: stmt, deferred: true });
      }
    });
    for (const m of t.matchAll(/\bALTER\s+TABLE\s+(?:ONLY\s+)?([`"\[]?[\w$.]+[`"\]]?)[\s\S]*?(?:CONSTRAINT\s+[`"\[]?(\w+)[`"\]]?\s+)?FOREIGN\s+KEY\s*\(([^)]*)\)\s*REFERENCES\s+([`"\[]?[\w$.]+[`"\]]?)\s*(?:\(([^)]*)\))?/gi)) {
      if (m[0].includes(';')) continue;
      this.fks.push({ from: normTable(m[1]), to: normTable(m[4]), label: `${m[2] ? m[2] + ': ' : ''}${m[3].replace(/[`"\[\]\s]/g, '')} → ${normTable(m[4])}${m[5] ? '.' + m[5].replace(/[`"\[\]\s]/g, '') : ''}` });
    }
  }

  // ---------------------------------------------------------------- Prisma schema
  parsePrisma(file) {
    const t = file.masked;
    for (const m of t.matchAll(/\bmodel\s+(\w+)\s*\{([^}]*)\}/g)) {
      const map = /@@map\(\s*"([^"]+)"/.exec(file.text.slice(m.index, m.index + m[0].length));
      const table = map ? map[1] : m[1];
      const columns = [...m[2].matchAll(/^\s*(\w+)\s+(\w+[?\[\]]*)/gm)].filter((c) => !c[1].startsWith('@')).map((c) => `${c[1]} ${c[2]}`);
      this.addObject(table, 'table', file, lineAt(file, m.index), { columns });
      this.entities.set(m[1], { table, file: file.rel });
      const rel = new Map();
      for (const f of m[2].matchAll(/^\s*(\w+)\s+([A-Z]\w*)(\[\])?\??(?=\s|$)/gm)) rel.set(f[1], f[2]);
      this.relations.set(m[1], rel);
      for (const r of m[2].matchAll(/^\s*(\w+)\s+(\w+)\??\s+@relation\([^)]*fields:\s*\[([^\]]*)\]/gm)) {
        this.pendingFks.push({ from: m[1], to: r[2], label: `${r[3].trim()} → ${r[2]}` });
      }
    }
  }

  // ---------------------------------------------------------------- ORM entities and migrations in code
  scanCode(file) {
    const t = file.masked, x = file.text, L = (i) => lineAt(file, i);
    const str = (i) => file.strings.find((s) => s.start >= i)?.value;
    const lang = file.lang;
    const addEntity = (name, table, idx, explicit) => { if (!this.entities.has(name) || explicit) this.entities.set(name, { table: table ?? null, file: file.rel, line: L(idx), explicit: !!explicit }); };

    // SQL kept in named constants (const SQL = "SELECT ...")
    for (const s of file.strings) {
      if (!looksLikeSql(s.value)) continue;
      const before = t.slice(Math.max(0, s.start - 120), s.start);
      const m = /([A-Za-z_]\w*)\s*(?::\s*[\w<>\[\]]+\s*)?(?::=|=)\s*(?:@|\$|f|r|"""|'''|`)?["'`]*$/.exec(before);
      if (m) this.sqlConsts.set(m[1], (this.sqlConsts.get(m[1]) ?? '') + ' ' + s.value);
    }

    if (lang === 'cs') {
      for (const m of t.matchAll(/\bDbSet<\s*(\w+)\s*>\s+(\w+)/g)) { this.dbSets.set(m[2], m[1]); addEntity(m[1], m[2], m.index); }
      for (const m of t.matchAll(/\[Table\(\s*"/g)) { const name = str(m.index); const cls = /class\s+(\w+)/.exec(t.slice(m.index, m.index + 400)); if (cls) addEntity(cls[1], name, m.index, true); }
      for (const m of t.matchAll(/Entity<\s*(\w+)\s*>\s*\(\s*\)[\s\S]{0,300}?\.ToTable\(\s*"/g)) addEntity(m[1], str(m.index + m[0].length - 1), m.index, true);
      for (const m of t.matchAll(/\bCreateTable\(\s*name:\s*"/g)) {
        const table = str(m.index); const end = t.indexOf('CreateTable(', m.index + 10); const block = x.slice(m.index, end < 0 ? x.length : end);
        this.addObject(table, 'table', file, L(m.index));
        for (const fk of block.matchAll(/principalTable:\s*"(\w+)"/g)) this.fks.push({ from: normTable(table), to: normTable(fk[1]), label: `${table} → ${fk[1]} (migration)` });
      }
    }
    if (lang === 'java' || lang === 'kt') {
      for (const m of t.matchAll(/@Entity\b/g)) {
        const seg = x.slice(m.index, m.index + 600);
        const cls = /\bclass\s+(\w+)/.exec(seg); if (!cls) continue;
        const tbl = /@Table\s*\(\s*(?:name\s*=\s*)?"(\w+)"/.exec(seg);
        addEntity(cls[1], tbl?.[1], m.index, !!tbl);
        const clsStart = m.index + seg.indexOf(cls[0]);
        for (const r of t.slice(clsStart, clsStart + 20000).matchAll(/@(?:ManyToOne|OneToOne)\b[^;]*?(?:private|protected|public|val|var)?\s+(?:(\w+)\s+\w+\s*;|\w+\s*:\s*(\w+))/g)) this.pendingFks.push({ from: cls[1], to: r[1] ?? r[2], label: `${cls[1]} → ${r[1] ?? r[2]}` });
      }
      for (const m of t.matchAll(/\binterface\s+(\w+)\s*(?:<[^>]*>)?\s*(?:extends|:)\s*[\w.]*(?:Jpa|Crud|PagingAndSorting|ListCrud|Mongo|Reactive\w*|R2dbc|Coroutine\w*)?Repository\s*<\s*(\w+)/g)) {
        this.repoEntity.set(m[1], m[2]);
        const open = t.indexOf('{', m.index); const close = open > 0 ? matchBracket(t, open) : -1;
        for (const q of t.slice(open, close).matchAll(/@Query\s*\(/g)) {
          const a = open + q.index + q[0].length - 1; const b = matchBracket(t, a); if (b < 0) continue;
          const sql = file.strings.filter((s) => s.start > a && s.start < b).map((s) => s.value).join(' ');
          const meth = /(?:fun\s+|[\w<>\[\],?\s]+\s)(\w+)\s*\(/.exec(t.slice(b + 1, b + 400));
          if (meth && sql) this.repoQueries.set(`${m[1]}.${meth[1]}`, sql);
        }
      }
    }
    if (lang === 'py') {
      const declBases = new Set(['Base', 'Model', 'models.Model', 'db.Model', 'SQLModel', 'Document', 'AbstractUser', 'AbstractBaseUser']);
      for (const m of x.matchAll(/^(\w+)\s*=\s*(?:declarative_base|declarative_base\w*|registry\(\)\.generate_base)\(/gm)) declBases.add(m[1]);
      for (const m of t.matchAll(/^class\s+(\w+)\s*\(([^)]*)\)\s*:/gm)) if (/\bDeclarativeBase\b|\bDeclarativeBaseNoMeta\b/.test(m[2])) declBases.add(m[1]);
      for (const m of t.matchAll(/^class\s+(\w+)\s*\(([^)]*)\)\s*:/gm)) { const mm = /^\s+(?:queryset\s*=\s*(\w+)\.objects|model\s*=\s*(\w+)\s*$)/m.exec(x.slice(m.index, m.index + 3000).split(/\n(?=\S)/)[0]); if (mm) this.ownerModel.set(m[1], mm[1] ?? mm[2]); }
      for (const m of t.matchAll(/^class\s+(\w+)\s*\(([^)]*)\)\s*:/gm)) {
        const bases = m[2].split(',').map((b) => b.trim().split('=')[0].trim());
        if (/DeclarativeBase/.test(m[2]) || !bases.some((b) => declBases.has(b))) continue;
        if (/table\s*=\s*False/.test(m[2]) || (bases.includes('SQLModel') && !/table\s*=\s*True/.test(m[2]))) continue;
        if (/^\s+class\s+Meta\s*:[\s\S]*?abstract\s*=\s*True/m.test(x.slice(m.index, m.index + 3000).split(/\nclass\s/)[0])) continue;
        const end = t.slice(m.index + m[0].length).search(/^\S/m);
        const body = x.slice(m.index, end < 0 ? x.length : m.index + m[0].length + end);
        const tn = /__tablename__\s*=\s*["'](\w+)["']|db_table\s*=\s*["'](\w+)["']|__table__\s*=\s*["'](\w+)/.exec(body);
        addEntity(m[1], tn?.[1] ?? tn?.[2] ?? tn?.[3], m.index, !!tn);
        if (!tn && bases.some((b) => /models\.Model|^Model$/.test(b)) && /models\.py$/.test(file.rel)) this.entities.get(m[1]).djangoApp = file.rel.split('/').slice(-2, -1)[0];
        for (const r of body.matchAll(/(?:(\w+)\s*=\s*models\.)?(?:ForeignKey|OneToOneField)\(\s*["']?([\w.]+)["']?([^\n]*)/g)) {
          const to = r[2].includes('.') ? r[2].split('.')[0] : r[2];
          this.pendingFks.push({ from: m[1], to, label: `${m[1]} → ${r[2]}`, toIsTable: r[2].includes('.'), cascade: /CASCADE/.test(r[3]) });
          if (!r[2].includes('.')) {
            if (r[1]) { if (!this.relations.has(m[1])) this.relations.set(m[1], new Map()); this.relations.get(m[1]).set(r[1], to); }
            const rn = /related_name\s*=\s*["'](\w+)/.exec(r[3])?.[1] ?? `${m[1].toLowerCase()}_set`;
            if (!this.relations.has(to)) this.relations.set(to, new Map()); this.relations.get(to).set(rn, m[1]);
          }
        }
      }
      for (const m of t.matchAll(/\bTable\(\s*["']/g)) { const tn = str(m.index); this.addObject(tn, 'table', file, L(m.index)); const seg = x.slice(m.index, x.indexOf('\n)', m.index) + 1 || m.index + 2000); for (const r of seg.matchAll(/ForeignKey\(\s*["'](\w+)\./g)) this.fks.push({ from: normTable(tn), to: normTable(r[1]), label: `${tn} → ${r[1]}` }); }
    }
    if (lang === 'js' || lang === 'ts' || lang === 'vue' || lang === 'svelte') {
      for (const m of x.matchAll(/@Entity\(\s*(?:["'`](\w+)["'`]|\{[^}]*name:\s*["'`](\w+)["'`][^}]*\})?\s*\)\s*(?:export\s+)?(?:default\s+)?class\s+(\w+)/g)) {
        addEntity(m[3], m[1] ?? m[2], m.index, !!(m[1] ?? m[2]));
        const body = x.slice(m.index, m.index + 20000);
        for (const r of body.matchAll(/@(?:ManyToOne|OneToOne)\(\s*\(\)\s*=>\s*(\w+)/g)) this.pendingFks.push({ from: m[3], to: r[1], label: `${m[3]} → ${r[1]}` });
      }
      for (const m of x.matchAll(/(?:export\s+)?const\s+(\w+)\s*=\s*(?:pg|mysql|sqlite|singlestore)Table\(\s*["'`](\w+)["'`]/g)) {
        this.addObject(m[2], 'table', file, L(m.index)); addEntity(m[1], m[2], m.index, true);
        const body = x.slice(m.index, x.indexOf('\n});', m.index) > 0 ? x.indexOf('\n});', m.index) : m.index + 5000);
        for (const r of body.matchAll(/\.references\(\s*\(\)\s*=>\s*(\w+)\./g)) this.pendingFks.push({ from: m[1], to: r[1], label: `${m[2]} → ${r[1]}` });
      }
      for (const m of x.matchAll(/\.define\(\s*["'`](\w+)["'`]/g)) { const tn = /tableName:\s*["'`](\w+)/.exec(x.slice(m.index, m.index + 4000)); addEntity(m[1], tn?.[1], m.index, !!tn); }
      for (const m of x.matchAll(/class\s+(\w+)\s+extends\s+Model\b/g)) { const tn = /tableName:\s*["'`](\w+)/.exec(x.slice(m.index, m.index + 6000)); addEntity(m[1], tn?.[1], m.index, !!tn); }
      for (const m of x.matchAll(/\bmodel\(\s*["'`](\w+)["'`]\s*,/g)) addEntity(m[1], plural(m[1].toLowerCase()), m.index, false); // mongoose
      for (const m of x.matchAll(/\.createTable\(\s*["'`](\w+)["'`]/g)) {
        this.addObject(m[1], 'table', file, L(m.index));
        const seg = x.slice(m.index, m.index + 4000);
        for (const r of seg.matchAll(/\.references\(\s*["'`](?:(\w+)\.)?\w+["'`]\s*\)(?:\s*\.inTable\(\s*["'`](\w+))?/g)) if (r[1] ?? r[2]) this.fks.push({ from: normTable(m[1]), to: normTable(r[2] ?? r[1]), label: `${m[1]} → ${r[2] ?? r[1]}` });
      }
    }
    if (lang === 'php') {
      for (const m of t.matchAll(/class\s+(\w+)\s+extends\s+(?:\\?[\w\\]*\\)?(?:Model|Authenticatable|Pivot)\b/g)) {
        const body = x.slice(m.index, m.index + 8000);
        const tn = /\$table\s*=\s*['"](\w+)/.exec(body); addEntity(m[1], tn?.[1], m.index, !!tn);
        const rel = this.relations.get(m[1]) ?? new Map();
        for (const r of body.matchAll(/function\s+(\w+)\s*\([^)]*\)[^{]*\{\s*return\s+\$this->(?:belongsTo|hasMany|hasOne|belongsToMany|hasManyThrough|morphMany|morphOne)\(\s*\\?([\w\\]+)::class/g)) rel.set(r[1], r[2].split('\\').pop());
        this.relations.set(m[1], rel);
      }
      for (const m of x.matchAll(/#\[ORM\\Entity[\s\S]{0,300}?class\s+(\w+)/g)) { const tn = /#\[ORM\\Table\(\s*name:\s*['"](\w+)/.exec(m[0]); addEntity(m[1], tn?.[1], m.index, !!tn); }
      for (const m of x.matchAll(/Schema::create\(\s*['"](\w+)['"]/g)) {
        this.addObject(m[1], 'table', file, L(m.index));
        const seg = x.slice(m.index, x.indexOf('});', m.index) > 0 ? x.indexOf('});', m.index) : m.index + 4000);
        for (const r of seg.matchAll(/foreignId\(\s*['"](\w+?)_id['"]\s*\)\s*(?:->\w+\([^)]*\)\s*)*->constrained\(\s*(?:['"](\w+)['"])?/g)) this.fks.push({ from: normTable(m[1]), to: normTable(r[2] ?? plural(r[1])), label: `${r[1]}_id → ${r[2] ?? plural(r[1])}` });
        for (const r of seg.matchAll(/->on\(\s*['"](\w+)['"]/g)) this.fks.push({ from: normTable(m[1]), to: normTable(r[1]), label: `${m[1]} → ${r[1]}` });
      }
    }
    if (lang === 'rb') {
      for (const m of t.matchAll(/class\s+(\w+)\s*<\s*(?:ApplicationRecord|ActiveRecord::Base)/g)) { const tn = /self\.table_name\s*=\s*["'](\w+)/.exec(x.slice(m.index, m.index + 3000)); addEntity(m[1], tn?.[1], m.index, !!tn); }
      for (const m of x.matchAll(/create_table\s+[:"'](\w+)/g)) this.addObject(m[1], 'table', file, L(m.index));
      for (const m of x.matchAll(/add_foreign_key\s+[:"'](\w+)["']?\s*,\s*[:"'](\w+)/g)) this.fks.push({ from: normTable(m[1]), to: normTable(m[2]), label: `${m[1]} → ${m[2]}` });
    }
    if (lang === 'go') {
      for (const m of x.matchAll(/func\s*\(\s*\w*\s*\*?(\w+)\s*\)\s*TableName\(\)\s*string\s*\{\s*return\s*"(\w+)"/g)) addEntity(m[1], m[2], m.index, true);
      for (const m of t.matchAll(/type\s+(\w+)\s+struct\s*\{[^}]*\bgorm\.Model\b/g)) addEntity(m[1], null, m.index, false);
    }
  }

  /** After all files are scanned: map entities to tables and resolve entity-level foreign keys. */
  finish() {
    const known = () => new Set(this.objects.keys());
    for (const [name, e] of this.entities) {
      if (e.table && this.has(e.table)) { e.table = normTable(e.table); continue; }
      const s = snake(name);
      const cand = [e.table, name, s, plural(s), plural(name), s.replace(/_/g, '')].filter(Boolean).map((c) => c.toLowerCase());
      const hit = cand.find((c) => known().has(c)) ?? [...known()].find((k) => k.endsWith('_' + s) || k.endsWith('_' + plural(s)));
      if (hit) e.table = hit;
      else if (e.djangoApp && !e.table) { e.table = `${e.djangoApp}_${name.toLowerCase()}`; this.addObject(e.table, 'table', { rel: e.file }, e.line, { inferred: true, entity: name }); }
      else { e.table = (e.table ?? plural(s)).toLowerCase(); this.addObject(e.table, 'table', { rel: e.file }, e.line, { inferred: true, entity: name }); }
    }
    for (const fk of this.pendingFks) {
      const from = this.entities.get(fk.from)?.table ?? normTable(fk.from);
      const to = fk.toIsTable ? normTable(fk.to) : this.entities.get(fk.to)?.table ?? normTable(fk.to);
      if (this.has(from) && this.has(to)) this.fks.push({ from, to, label: fk.label, cascade: fk.cascade });
    }
    // routines / views / triggers -> tables they use
    const resolved = [];
    for (const u of this.uses) {
      if (u.op) { if (this.has(u.to)) resolved.push(u); continue; }
      for (const r of tableRefs(u.sql, this, { skip: u.from })) resolved.push({ from: u.from, to: r.table, op: r.op });
      for (const r of this.routines) if (r.name.toLowerCase() !== u.from && new RegExp(`\\b(?:CALL|EXEC(?:UTE)?|PERFORM|SELECT)\\s+[\\w.\\[\\]\`"]*\\b${escapeRe(r.name)}\\b`, 'i').test(u.sql)) resolved.push({ from: u.from, to: r.name.toLowerCase(), op: 'exec' });
    }
    this.uses = dedupe(resolved, (u) => `${u.from}|${u.to}|${u.op}`);
    this.fks = dedupe(this.fks.filter((f) => this.has(f.from) && this.has(f.to)), (f) => `${f.from}|${f.to}|${f.label}`);
  }
}

const PRISMA_OPS = 'findMany|findUnique|findUniqueOrThrow|findFirst|findFirstOrThrow|create|createMany|createManyAndReturn|update|updateMany|upsert|delete|deleteMany|count|aggregate|groupBy';
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dedupe = (arr, key) => { const seen = new Set(); return arr.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

export function looksLikeSql(s) {
  return /\bSELECT\b[\s\S]*\bFROM\b|\bINSERT\s+(?:IGNORE\s+)?INTO\b|\bUPDATE\s+[`"\[]?[\w.$]+[`"\]]?\s+(?:\w+\s+)?SET\b|\bDELETE\s+(?:\w+\s+)?FROM\b|\bMERGE\s+INTO\b|\bREPLACE\s+INTO\b|\bTRUNCATE\s+TABLE\b|\bCALL\s+[\w.]+\s*\(|\bEXEC(?:UTE)?\s+[\w.\[\]]+/i.test(s);
}

/** Table references inside SQL text, with the operation (read/insert/update/delete). */
export function tableRefs(sql, db, { allowUnknown = false, skip = null } = {}) {
  const out = [];
  const re = /\b(FROM|JOIN|INTO|UPDATE|TABLE|USING)\s+((?:[`"\[]?[\w$]+[`"\]]?\s*\.\s*)?[`"\[]?[\w$]+[`"\]]?)/gi;
  const ctes = new Set([...sql.matchAll(/\b(\w+)\s+AS\s*\(/gi)].map((m) => m[1].toLowerCase()));
  for (const m of sql.matchAll(re)) {
    const name = normTable(m[2]);
    if (!name || SQL_WORDS.has(name) || ctes.has(name) || name === skip || /^\d/.test(name)) continue;
    if (!db.has(name) && !allowUnknown) continue;
    const kw = m[1].toUpperCase();
    const head = sql.slice(0, m.index);
    const verbs = [...head.matchAll(/\b(SELECT|INSERT|UPDATE|DELETE|MERGE|REPLACE|TRUNCATE)\b/gi)];
    const verb = (verbs.length ? verbs[verbs.length - 1][1] : '').toUpperCase();
    let op = 'read';
    if (kw === 'INTO') op = verb === 'MERGE' ? 'update' : verb === 'SELECT' ? 'read' : 'insert';
    else if (kw === 'UPDATE') op = 'update';
    else if (kw === 'TABLE') op = verb === 'TRUNCATE' ? 'delete' : /CREATE\s+(?:\w+\s+)*$|ALTER\s+$|DROP\s+$/i.test(head) ? null : 'read';
    else if (kw === 'FROM' && verb === 'DELETE') op = 'delete';
    if (!op) continue;
    out.push({ table: name, op });
  }
  return out;
}

export function opFromMethod(name) {
  const n = name.toLowerCase();
  if (/^(delete|remove|destroy|drop|truncate|detach|purge|erase)/.test(n)) return 'delete';
  if (/^(create|insert|add|persist|store|bulk_?create|attach|new|push|append|save_?all|createmany|insertmany|bulkinsert)/.test(n)) return 'insert';
  if (/^(update|set|increment|decrement|upsert|merge|patch|modify|replace|save|touch|restore|bulkupdate)/.test(n)) return 'update';
  return 'read';
}

/**
 * Direct DB access inside a function body: [{ table, op, via, detail }].
 * Raw SQL (incl. SQL constants referenced by name), stored procedure calls, ORM / query-builder calls on known entities.
 */
export function dbAccessIn(fn, db) {
  const file = fn.file;
  const out = [];
  const masked = file.masked.slice(fn.bodyStart, fn.bodyEnd);
  const strs = stringsIn(file, fn.bodyStart, fn.bodyEnd).map((s) => s.value);
  for (const [name, sql] of db.sqlConsts) if (new RegExp(`(?<![\\w$])${escapeRe(name)}(?![\\w$])`).test(masked)) strs.push(sql);
  const joined = strs.join(' ');
  const noSchema = ![...db.objects.values()].some((o) => o.kind === 'table' && !o.inferred);
  if (looksLikeSql(joined)) {
    const sqlParts = strs.filter((s) => s.trim()).join(' ').replace(/\s+/g, ' ').trim();
    for (const r of tableRefs(joined, db, { allowUnknown: noSchema })) out.push({ ...r, via: 'sql', detail: sqlParts });
  }
  // stored procedures / functions
  for (const r of db.routines) {
    const re = new RegExp(`(?:\\b(?:CALL|EXEC(?:UTE)?)\\s+[\\w.\\[\\]\`"]*)?\\b${escapeRe(r.name)}\\b`, 'i');
    if (strs.some((s) => re.test(s) && (s.trim().toLowerCase() === r.name.toLowerCase() || /\b(CALL|EXEC|EXECUTE|SELECT)\b/i.test(s) || s.trim().split(/\s+/).length === 1))) out.push({ table: r.name.toLowerCase(), op: 'exec', via: 'routine', detail: r.name });
  }
  // ORM / query builders
  for (const [ent, e] of db.entities) {
    if (!e.table) continue;
    const E = escapeRe(ent);
    const pats = [
      [new RegExp(`(?<![\\w$.])${E}\\s*(?:\\.|::)\\s*(?:objects\\s*\\.\\s*|query\\s*\\(\\s*\\)\\s*->\\s*)?(\\w+)\\s*\\(`, 'g'), 1],
      [new RegExp(`\\bSet<\\s*${E}\\s*>\\s*\\(\\s*\\)(?:\\s*\\.\\s*(\\w+))?`, 'g'), 1],
      [new RegExp(`\\b(?:query|select|getRepository|getCustomRepository|InjectRepository|Model|insert|update|delete|from|into|get|get_object_or_404|get_list_or_404|merge|scalars|exec)\\s*\\(\\s*(?:select\\(\\s*)?&?(?:[\\w$]+\\.)*${E}\\b(?!\\s*\\()(?:\\s*\\{\\s*\\})?\\s*\\)?(?:\\s*\\.\\s*(\\w+))?`, 'g'), 1],
      [new RegExp(`\\b[\\w$]+\\s*\\.\\s*${escapeRe(lcfirst(ent))}\\s*\\.\\s*(${PRISMA_OPS})\\s*\\(`, 'g'), 1],
    ];
    for (const [re, g] of pats) for (const m of masked.matchAll(re)) {
      const method = m[g] ?? 'query';
      if (/^(objects|query)$/.test(method) && !m[0].includes('(')) continue;
      if (/^(class|name|prototype|constructor|length|toString|init|associate|hasMany|belongsTo|Meta)$/.test(method)) continue;
      const head = masked.slice(Math.max(0, m.index - 30), m.index);
      if (/\b(?:new|class|extends|import|type|interface)\s+$|<\s*$/.test(head)) continue;
      let op = opFromMethod(method);
      const callee = /\b(\w+)\s*\(\s*(?:select\(\s*)?&?(?:[\w$]+\.)*$/.exec(m[0].split(new RegExp(`\\b${E}\\b`))[0])?.[1] ?? '';
      if (/^(insert|into)$/i.test(callee)) op = 'insert';
      else if (/^(update)$/i.test(callee)) op = 'update';
      else if (/^(delete)$/i.test(callee)) op = 'delete';
      else if (/^(query|select|get|get_object_or_404|get_list_or_404|scalars|exec|from|getRepository|Model)$/.test(callee) && !m[g]) op = 'read';
      out.push({ table: e.table, op, via: 'orm', detail: `${ent}.${method}` });
      // Prisma / ORM eager loading: include: { orders: true } / select: { customer: ... } reads the related tables too
      const rel = db.relations.get(ent);
      if (rel && masked[m.index + m[0].length - 1] === '(') {
        const close = matchBracket(file.masked, fn.bodyStart + m.index + m[0].length - 1);
        const args = close > 0 ? file.masked.slice(fn.bodyStart + m.index + m[0].length, close) : '';
        for (const blk of args.matchAll(/\b(?:include|select)\s*:\s*\{/g)) {
          const o = fn.bodyStart + m.index + m[0].length + blk.index + blk[0].length - 1; const c = matchBracket(file.masked, o);
          const keys = [...file.masked.slice(o + 1, c).matchAll(/(?:^|[,{\s])(\w+)\s*:/g)].map((k) => k[1]);
          for (const k of keys) { const target = db.entities.get(rel.get(k)); if (target?.table) out.push({ table: target.table, op: 'read', via: 'orm', detail: `${ent}.${method} include ${k}` }); }
        }
      }
    }
  }
  // instances: x = Customer(...) / new Customer(...) + session.add(x) / save()  -> insert;  session.delete(x) with x: Customer -> delete
  const sig = file.masked.slice(fn.start, fn.bodyStart) + masked;
  for (const [ent, e] of db.entities) {
    if (!e.table) continue;
    const E = escapeRe(ent);
    const inst = new RegExp(`(?<![\\w$])(\\w+)[ \\t]*(?::[ \\t]*[\\w.]+[ \\t]*)?=[ \\t]*(?:new\\s+|await\\s+)?(?:[\\w$]+\\.)*${E}\\s*\\(`, 'g');
    for (const m of masked.matchAll(inst)) if (new RegExp(`\\.(?:add|add_all|save|persist|insert|create)\\s*\\(\\s*\\[?\\s*${m[1]}\\b|\\b${m[1]}\\s*\\.\\s*(?:save|insert|create)\\s*\\(`).test(masked)) out.push({ table: e.table, op: 'insert', via: 'orm', detail: `${ent}(…) save` });
    for (const m of masked.matchAll(/\.(delete|remove|destroy)\s*\(\s*(\w+)\s*\)/g)) if (new RegExp(`\\b${m[2]}\\s*:\\s*(?:[\\w$]+\\.)*${E}\\b|\\b${E}(?:<[^>]*>)?\\s+${m[2]}\\b|\\$?${m[2]}\\s*=\\s*(?:[\\w$]+\\.)*${E}(?:\\.|::)`).test(sig)) out.push({ table: e.table, op: 'delete', via: 'orm', detail: `${ent}.${m[1]}` });
  }
  // typed entity variables: Product $product / product: Product / Product product  ->  $product->update() / product.save() / $category->products()
  for (const [ent, e] of db.entities) {
    if (!e.table) continue;
    const E = escapeRe(ent);
    const vars = new Set([...sig.matchAll(new RegExp(`\\b${E}\\s+\\$?(\\w+)|\\$?(\\w+)\\s*:\\s*(?:[\\w$]+\\.)*${E}\\b(?![\\w.\\[<])`, 'g'))].map((m) => m[1] ?? m[2]).filter((v) => v && !/^(self|this|cls|return)$/.test(v)));
    const rel = db.relations.get(ent);
    for (const v of vars) {
      if (fn.lang === 'php' && fn.role === 1) out.push({ table: e.table, op: 'read', via: 'orm', detail: `${ent} binding` }); // Laravel route-model binding
      for (const m of masked.matchAll(new RegExp(`\\$?\\b${v}\\s*(?:->|\\.)\\s*(\\w+)\\s*\\(`, 'g'))) {
        const target = rel?.get(m[1]) ? db.entities.get(rel.get(m[1])) : null;
        if (target?.table) { out.push({ table: target.table, op: 'read', via: 'orm', detail: `${ent}.${m[1]}()` }); continue; }
        if (/^(save|update|delete|destroy|remove|refresh|fresh|load|loadCount|reload|increment|decrement|forceDelete|restore|push|touch|saveOrFail|updateOrFail|deleteOrFail)$/.test(m[1])) out.push({ table: e.table, op: /^(fresh|refresh|load|loadCount|reload)$/.test(m[1]) ? 'read' : opFromMethod(m[1]), via: 'orm', detail: `${ent}.${m[1]}` });
      }
    }
  }
  // eager loading by relation name: ->with('category'), load(['reviews' => ...]), withCount('products'), select_related('customer'), Include(x => x.Orders)
  const relTargets = new Map();
  for (const [ent, rel] of db.relations) for (const [name, target] of rel) { const t = db.entities.get(target)?.table; if (t) relTargets.set(name, t); }
  if (relTargets.size) {
    const origBody = file.text.slice(fn.bodyStart, fn.bodyEnd);
    for (const m of origBody.matchAll(/\b(?:with|load|withCount|loadCount|has|whereHas|doesntHave|select_related|prefetch_related|joinedload|selectinload|Include|ThenInclude)\s*\(([^;]*?)\)\s*(?:->|\.|;|$)/gm)) {
      for (const n of m[1].matchAll(/['"](\w+)(?:\.\w+)*['"]|\.\s*(\w+)\s*$/g)) { const t = relTargets.get(n[1] ?? n[2]); if (t) out.push({ table: t, op: 'read', via: 'orm', detail: `include ${n[1] ?? n[2]}` }); }
    }
  }
  // python related managers: customer.orders.all(), order.items.filter(...)
  if (fn.lang === 'py') for (const m of masked.matchAll(/\.\s*(\w+)\s*\.\s*(?:all|filter|exclude|count|exists|first|last|get|order_by|values|aggregate|annotate|create|update|delete)\s*\(/g)) { const t = relTargets.get(m[1]); if (t) out.push({ table: t, op: 'read', via: 'orm', detail: `related ${m[1]}` }); }
  // DRF/Django class-based views: self.get_object() / get_queryset() read the view's model
  const vm = fn.owner && db.ownerModel?.get(fn.owner);
  if (vm && db.entities.get(vm)?.table && /\b(?:get_object|get_queryset|self\.queryset)\b/.test(masked)) out.push({ table: db.entities.get(vm).table, op: 'read', via: 'orm', detail: `${vm} (view queryset)` });
  // validation rules that query tables: 'exists:categories,id', 'unique:users,email', Rule::exists('t')
  for (const m of file.text.slice(fn.bodyStart, fn.bodyEnd).matchAll(/['"](?:[^'"]*\|)?(?:exists|unique):(\w+)|Rule::(?:exists|unique)\(\s*['"](\w+)/g)) { const t = m[1] ?? m[2]; if (db.has(t)) out.push({ table: normTable(t), op: 'read', via: 'validation', detail: `rule ${m[0].replace(/^['"](?:[^'"]*\|)?/, '').replace(/\(\s*['"]/, ':')}` }); }
  // EF DbSet properties: _db.Customers.Where(..)
  for (const [prop, ent] of db.dbSets) {
    const e = db.entities.get(ent); if (!e?.table) continue;
    for (const m of masked.matchAll(new RegExp(`\\b\\w+\\s*\\.\\s*${escapeRe(prop)}\\b(?:\\s*\\.\\s*(\\w+))?`, 'g'))) out.push({ table: e.table, op: opFromMethod(m[1] ?? 'read'), via: 'orm', detail: `${prop}.${m[1] ?? ''}` });
  }
  // string-based query builders: knex('t'), db('t'), DB::table('t'), .from('t'), .table('t'), .into('t'), supabase.from('t'), collection('t')
  const orig = file.text.slice(fn.bodyStart, fn.bodyEnd);
  for (const m of orig.matchAll(/(?:\b(?:knex|db|trx|tx|qb|sql|DB::table|table|from|into|collection|Table)|\.from|\.table|\.into)\(\s*["'`](\w+)["'`]\s*\)(?:\s*(?:\.|->)\s*(\w+))?/g)) {
    if (!db.has(m[1])) continue;
    out.push({ table: normTable(m[1]), op: opFromMethod(m[2] ?? 'select'), via: 'builder', detail: m[0].slice(0, 80) });
  }
  return dedupe(out, (r) => `${r.table}|${r.op}|${r.via}|${r.detail}`);
}
