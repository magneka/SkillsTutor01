# graph.json format

```jsonc
{
  "application": "shop",                 // title shown in the viewer
  "generatedAt": "2026-12-06T15:00:00Z",
  "layers": ["page", "endpoint", "method", "query", "table"],
  "counts": { "page": 19, "endpoint": 33, ... },          // optional, recomputed by build-viewer
  "detected": { "frameworks": ["aspnet", "router-config"], "database": ["table"] },  // optional
  "warnings": ["..."],                                     // optional, shown as a hover list in the viewer
  "nodes": [ ... ],
  "links": [ ... ]
}
```

## Nodes

Required: `id` (unique), `type` (one of the five layers). Everything else is optional and shown in the details panel when present.

| field | used for |
|---|---|
| `name` | label (defaults to id) |
| `file`, `line` | "file:line" in the details panel (paths relative to the project root) |
| `path` | pages: the route (`/orders`); endpoints: the route path |
| `verb`, `auth`, `framework`, `action` | endpoints |
| `unmatched: true` | endpoint called by the frontend with no backend route (drawn red) |
| `sql`, `via`, `signature`, `helpers` | queries / methods |
| `subtype` | tables: `table`, `view`, `procedure`, `function`, `trigger` (coloured differently) |
| `columns`, `body`, `inferred`, `entity` | tables (`inferred`: name derived from an ORM model, no DDL found) |

Id convention used by the extractor (keep it when adding nodes so overrides stay stable):
`page:/orders` · `endpoint:GET /api/orders/{id}` · `method:OrderService.GetAsync` · `query:OrderRepository.GetByIdAsync` · `table:uc_orders` (lower-case table key).

## Links

`{ "source": "<id>", "target": "<id>", "kind": "...", "label": "optional" }` — direction is always caller → callee / code → data.

| kind | between |
|---|---|
| `fetches` / `mutates` | page → endpoint (GET/HEAD vs. writes) |
| `calls` | endpoint → method, method → method/query, query → query |
| `read` / `insert` / `update` / `delete` | query (or routine/view) → table |
| `exec` | query/routine → stored procedure/function |
| `trigger` | trigger → table |
| `foreign-key` | table → referenced table (not followed when tracing) |

## Overrides (`graph3d.overrides.json` next to graph.json)

```jsonc
{
  "exclude": ["regex on node id", ...],          // delete nodes (and their links)
  "nodes": [ { "id": "...", "type": "...", ... } ], // add, or merge into an existing node with the same id
  "links": [ { "source": "...", "target": "...", "kind": "calls" } ],
  "removeLinks": [ { "source": "...", "target": "...", "kind": "optional" } ],
  "rename": { "<id>": "new label" }
}
```
