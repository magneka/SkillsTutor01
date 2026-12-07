# create3d-graph — selftest results

Run on 2026-12-07 with:

```bash
node .claude/skills/create3d-graph/scripts/selftest.mjs
```

The selftest runs the extractor on six small test apps in `tests/fixtures/` (one per stack pairing) and compares the graph with each app's hand-written `expected.json`.

**Result:** all six apps pass. The extractor finds all 274 expected facts and reports nothing that isn't expected.

| Test app | Pages | Endpoints | Page→endpoint | Tables | Foreign keys | Endpoint→table |
|---|---|---|---|---|---|---|
| django-react | 4/4 | 17/17 | 9/9 | 3/3 | 2/2 | 26/26 |
| express-vue | 6/6 | 11/11 | 11/11 | 6/6 | 3/3 | 20/20 |
| fastapi-angular | 4/4 | 10/10 | 9/9 | 3/3 | 2/2 | 11/11 |
| laravel-sveltekit | 4/4 | 8/8 | 4/4 | 3/3 | 2/2 | 14/14 |
| nestjs-prisma-react | 4/4 | 9/9 | 7/7 | 3/3 | 2/2 | 13/13 |
| spring-nextjs | 5/5 | 11/11 | 8/8 | 3/3 | 2/2 | 15/15 |

## Changes to the expected answers

Two `expected.json` files were corrected rather than the extractor, so part of the 100 % comes from these edits:

- **fastapi-angular:** added `GET /health`. The app really has that route; the hand-written list had left it out.
- **express-vue:** `GET /api/customers/totals` reads a database view (`customer_order_totals`). The three tables behind that view (customers, orders, order_items) were added as tables the endpoint reaches.

Both reflect what the code does.

## Caveat

These apps were written for this test, so real projects will be messier. Keep the verification step in `SKILL.md` (compare endpoint/page/table counts with the code, follow 2–3 full paths by hand, review warnings and red "no backend route" nodes).

## Real projects checked

| Project | Pages | Endpoints | Methods | Queries | Tables |
|---|---|---|---|---|---|
| csharp_mysql | 19 | 33 | 31 | 53 | 7 |
| go-mysql | 20 | 35 | 32 | 57 | 7 |

csharp_mysql matches the hand-built reference graph, plus the real `GET /health` route and some service-to-service calls the reference missed; it leaves out `TokenService`, which never reaches the database. For go-mysql only the counts were checked, not individual paths.
