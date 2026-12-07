---
name: create3d-graph
description: Create an interactive 3D graph of an application and its database — frontend pages → API endpoints → API (service) methods → DB queries → DB tables, views, procedures and functions — as a graph.json plus a self-contained index.html viewer. Works across common stacks (React, Vue, Angular, Svelte/SvelteKit, Next.js, Nuxt; ASP.NET, Spring, Express/NestJS/Fastify, FastAPI/Flask/Django, Go, Laravel, Rails; raw SQL, Dapper/JDBC/pg, EF Core, JPA, Prisma, SQLAlchemy, Django ORM, Eloquent, ActiveRecord, TypeORM, Sequelize, Drizzle, knex). Use when the user wants to visualize, map, or "see" their application architecture, call graph, data flow, or which pages/endpoints touch which tables.
---

# create3d-graph

Builds a layered 3D map of an application:

| Layer (top → bottom) | What it contains |
|---|---|
| `page` | Frontend routes/pages (router configs, file-based routes, navigation lists) |
| `endpoint` | Backend HTTP routes (verb + path), plus client calls with no matching route (shown red) |
| `method` | Service/business functions reached from endpoints that lead to the DB |
| `query` | Data-access functions (repositories/DAOs) and inline SQL/ORM calls |
| `table` | Tables, views, stored procedures, functions, triggers (with foreign keys) |

Output goes to `<project>/graph3d/`: `graph.json` (the data) and `index.html` (open it in a browser; it loads the 3D library from esm.sh, so it needs internet).

## Steps

1. **Find the project root** — the folder containing both frontend and backend (monorepos are fine). Note which languages/frameworks you see; it tells you what to verify later.

2. **Run the extractor** (Node ≥ 18, no npm install needed):
   ```bash
   node .claude/skills/create3d-graph/scripts/extract.mjs <projectRoot>
   # options: --out <dir> (default <projectRoot>/graph3d)  --name "<title>"  --exclude <regex> (repeatable)  --verbose
   ```
   Read the summary it prints: detected frameworks, node counts per layer, *endpoints without downstream*, *pages without API calls*, *client calls with no backend route*, and warnings.

3. **Verify against the code — don't trust the counts blindly.** The extractor is heuristic (regex + name/type resolution, no compiler). Check at least:
   - **Endpoints**: count the routes yourself (grep route attributes/registrations) and compare with the `endpoint` count. Missing ones usually mean an unusual routing style.
   - **Pages**: compare with the router config / pages folder.
   - **Sample 2–3 full paths**: pick a page that saves data and follow it in code (page → API client → route → service → repository → SQL). Compare with the links in `graph.json` (`jq '.links[] | select(.source=="page:/orders")' graph.json`).
   - **Tables**: compare with the schema/migrations/models.
   - Look at every *warning* and every red "no backend route" endpoint: it is either an external API (fine), a proxy/rewrite prefix, or something the extractor missed.
   See `references/frameworks.md` for what each stack supports and its known blind spots.

4. **Fix gaps durably with overrides** — never hand-edit `graph.json` (it is regenerated). Create `<out>/graph3d.overrides.json` and re-run step 2; it is applied automatically:
   ```json
   {
     "exclude": ["^endpoint:GET /health$", "^page:/styleguide"],
     "nodes":  [{ "id": "endpoint:GET /api/report", "type": "endpoint", "name": "GET /api/report", "file": "src/Report.cs", "line": 12 }],
     "links":  [{ "source": "page:/reports", "target": "endpoint:GET /api/report", "kind": "fetches" }],
     "removeLinks": [{ "source": "method:A.b", "target": "query:C.d" }],
     "rename": { "page:/": "Home (/)" }
   }
   ```
   Node ids are `<type>:<name>` — copy them from `graph.json`. Persistent options (name, exclude) can go in `<out>/graph3d.config.json`: `{ "name": "Shop", "exclude": ["legacy/"] }`.

5. **Unsupported stack?** (e.g. GraphQL/tRPC/gRPC, Elixir, a custom router) — keep what the extractor found and add the rest via overrides, or write `graph.json` yourself following `references/graph-schema.md` and build the viewer:
   ```bash
   node .claude/skills/create3d-graph/scripts/build-viewer.mjs <out>/graph.json
   ```

6. **Check the viewer renders** if you can (headless Chrome screenshot of `index.html`, wait ~8 s for layout), then tell the user how to open it.

7. **Report**: node counts per layer, what you verified and how, what is approximate or missing, and the command to regenerate. Don't commit the output unless asked.

## Viewer controls (tell the user)

Click a node to trace everything it reaches up and down the stack (and see file:line, SQL, columns, auth, "touches tables", "used by pages"). Drag = rotate, scroll/pinch = zoom toward the pointer, right-drag = pan; `+`/`−`/`F` zoom/fit, `Esc` clears. Toggles for labels, layers, unconnected nodes, foreign keys, animated flow, label size. Large graphs (> 350 nodes) start with labels off.

## Testing the skill itself

`node .claude/skills/create3d-graph/scripts/selftest.mjs` runs the extractor on the fixture apps in `tests/fixtures/*` (one per stack) and reports precision/recall against each fixture's hand-written `expected.json`. Run it after changing the extractor.
