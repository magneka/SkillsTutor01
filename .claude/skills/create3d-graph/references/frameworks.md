# Supported stacks and known blind spots

The extractor is regex + name/type resolution — no compiler, no runtime. It reads every source file once, so a
100k-line repo takes a second or two. Use this list to decide what to verify by hand after a run.

Measured with `scripts/selftest.mjs` (6 fixture apps, 274 hand-checked facts: pages, endpoints, page→endpoint,
tables, foreign keys, endpoint→table): 100 % recall. Real projects will be messier, so always do step 3 of SKILL.md.

## Frontend (pages + HTTP calls)

| Stack | Pages from | HTTP calls from |
|---|---|---|
| React (Vite/CRA) | `createBrowserRouter`/route objects, `<Route path>` JSX, navigation arrays | `fetch`, axios (+ instances), wrapper functions (`api.get(url)`, `request('/x')`), RTK Query endpoints + generated hooks |
| Next.js | `app/**/page.tsx`, `pages/**` | as React; `app/api/**/route.ts` and `pages/api/**` count as backend endpoints |
| Vue / Nuxt | `vue-router` route arrays, Nuxt `pages/**` | fetch/axios/`$fetch`/`useFetch`, wrappers |
| Angular | `Routes` arrays (`path` + `component`/`loadComponent`) | `HttpClient` via injected `http` field, URLs as literals, template strings, `const`s or `this.urlField` |
| Svelte / SvelteKit | `src/routes/**/+page.svelte` | fetch in `+page.ts`/`+page.server.ts` and components, wrappers |

A page owns the API calls in its component file, the components/services it imports (depth 6) and, for Angular,
the child components used in its template.

**Blind spots:** URLs built at runtime from config objects or string maps; GraphQL / tRPC / gRPC-web (no endpoints);
calls made from a global store (Redux thunks, Pinia, NgRx effects) are attributed only if the page imports the
store module that contains them; menus rendered from server data; base URLs set in a proxy (`/api` rewrite) — the
matcher tolerates a missing/extra prefix but check red "no backend route" nodes.

## Backend (endpoints + call graph)

| Stack | Endpoints from |
|---|---|
| ASP.NET Core | `[Route]` + `[HttpGet]…` attributes on controllers, minimal APIs (`MapGet`, `MapGroup` prefixes) |
| Spring / Micronaut / JAX-RS | `@RequestMapping`/`@GetMapping…`, `@Path` + `@GET` |
| NestJS | `@Controller('x')` + `@Get()…`, `setGlobalPrefix` |
| Express / Fastify / Koa / Hono | `app.get/post…`, `router.route().get()`, `app.use('/prefix', router)` mounts across files, fastify `register(..., { prefix })` |
| FastAPI / Flask | decorators on `APIRouter`/`Blueprint`/app, `include_router`/`register_blueprint` prefixes |
| Django / DRF | `urlpatterns` (`path`, `re_path`, `include`), class-based views (`get`/`post` methods), `@api_view([...])`, router `register` → ModelViewSet / ReadOnlyModelViewSet actions, `@action(detail=…)`, DefaultRouter root |
| Go | `net/http` `HandleFunc` (incl. Go 1.22 `"GET /x"` patterns), gin, echo, chi (incl. `Route`/`Group` closures), gorilla/mux `.Methods()` |
| Laravel | `Route::get…`, `Route::prefix()->group()`, `apiResource`/`resource` |
| Rails / Sinatra | `routes.rb` verbs, `resources`/`namespace`/`scope`; Sinatra `get '/x' do` |

From each endpoint handler the extractor follows calls: receiver types from fields/constructor parameters/`inject()`,
imports, `this`/`self`, same-class helpers (private helpers are folded into their caller), base classes, and
name similarity as a last resort. Service functions become `method` nodes only if they eventually reach the DB.

**Blind spots:** dependency injection by interface with several implementations (picks by name similarity);
dynamic dispatch (strategy maps, reflection, `getattr`); handlers registered in loops; middleware-only behaviour;
message queues/background jobs (shown only if a data function is unreached — it still appears in the query layer).

## Database (queries + tables)

| Source | What is read |
|---|---|
| SQL files / migrations | `CREATE TABLE/VIEW/PROCEDURE/FUNCTION/TRIGGER`, inline and `ALTER TABLE` foreign keys; views/routines/triggers linked to the tables they use |
| Raw SQL in code | strings that look like SQL (also `const SQL = "…"` used later), Dapper/JDBC/pg/mysql2/database/sql/`cursor.execute`/`DB::select`; tables + op (read/insert/update/delete) and `CALL`/`EXEC` of routines |
| EF Core | `DbSet<T>`, `[Table]`, `ToTable`, migrations, `_db.Customers.Where…`, `Include` |
| JPA / Spring Data | `@Entity`/`@Table`, `@ManyToOne`, repository interfaces (derived queries + inherited CRUD + `@Query`) |
| Prisma | `schema.prisma` models/`@@map`/relations, `prisma.x.findMany…`, `include`/`select` relations, transactions |
| TypeORM / Sequelize / Drizzle / knex / Mongoose | entities/models/tables, repository and model calls, query builders |
| SQLAlchemy / Django ORM | declarative models (`__tablename__`), Django `app_model` default table names + `db_table`, `ForeignKey` (incl. `related_name`, CASCADE), `Model.objects…`, `session.query/select`, related managers |
| Eloquent / Doctrine | models (`$table`), relations (`belongsTo`/`hasMany`…), static calls, `with/load/withCount`, typed `$model->update()`, route-model binding, `exists:`/`unique:` validation rules, migrations |
| ActiveRecord / GORM | models, `schema.rb`, `TableName()`, `db.Where(...).Find(&x)` |

Tables without DDL are **inferred** from model names (marked `inferred` in the details panel) — check their real names.

**Blind spots:** SQL assembled from many fragments; tables named by variables; stored procedures called through
a generic helper with a variable name; cascades are only modelled for Django `on_delete=CASCADE` and DRF destroy;
NoSQL collections appear as tables only for Mongoose/Prisma models.

## Not supported (use overrides or write graph.json yourself)

GraphQL resolvers, tRPC, gRPC, WebSockets/SignalR hubs, Elixir/Phoenix, Kotlin Ktor routing DSL,
serverless function configs (`serverless.yml`, `function.json`), mobile clients.
