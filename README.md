# Claude Code skills: from website to working app

This repository is a collection of [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills). Together they take a website's look and turn it into a design system. From that design system they generate complete, tested applications in many frameworks. There are also skills for REST APIs, Docker development environments, PowerPoint templates and architecture graphs.

It started with one assignment (see [Oppgaver/Oppdrag.txt](Oppgaver/Oppdrag.txt), in Norwegian): build a React framework and component library in the colours and fonts of uc.no, with multi-language support and large tables sorted by each country's rules.

## Skills at a glance

**Design system**

| Skill | What it does |
|---|---|
| [creating-design-system](#creating-design-system) | Website → design system (tokens + one self-contained HTML file) |

**Frontend apps from a design system**

| Skill | What it does |
|---|---|
| [react-from-design](#react-from-design) | React app (Vite, TypeScript, Redux Toolkit) |
| [vue-from-design](#vue-from-design) | Vue 3 app (Vite, TypeScript, Pinia) |
| [svelte-from-design](#svelte-from-design) | Svelte 5 app (Vite, TypeScript, runes) |
| [angular-from-design](#angular-from-design) | Angular 21 app (standalone, signals) |
| [elm-from-design](#elm-from-design) | Elm 0.19 app (Vite) |
| [rustwasm-from-design](#rustwasm-from-design) | Rust/WebAssembly app (Yew, Trunk) |
| [aspmvc-from-design](#aspmvc-from-design) | ASP.NET Core MVC app (.NET 10, Razor) |
| [blazor-from-design](#blazor-from-design) | Blazor WebAssembly app (.NET 10) |

**Other output from a design system**

| Skill | What it does |
|---|---|
| [powerpoint-from-design](#powerpoint-from-design) | PowerPoint template or presentation in the brand's look |

**Backend**

| Skill | What it does |
|---|---|
| [create-rest-api](#create-rest-api) | Layered REST API in any programming language, on any SQL database, with Docker, JWT and Swagger |
| [add-repository](#add-repository) | Adds tables/repositories to a create-rest-api project |

**Development environment**

| Skill | What it does |
|---|---|
| [docker-frontend](#docker-frontend) | Docker dev environment for a frontend app, with VS Code attach and debugging |

**Analysis**

| Skill | What it does |
|---|---|
| [create3d-graph](#create3d-graph) | Interactive 3D map: pages → endpoints → services → queries → tables |

## How it works
Lets say you want to use the us.no webpage layout.  You will use following steps. First create the design system. This may be used to implement a frontend application based on the design system.
Example "react-from-design" to create a react application.
```
 website (https://uc.no)
        │  creating-design-system
        ▼
 design-systems/<slug>/        tokens.json + one self-contained index.html
        │  <framework>-from-design            │  powerpoint-from-design
        ▼                                     ▼
 react-apps/<slug>/, vue-apps/<slug>/, …     <slug>-template.pptx
        │  docker-frontend (optional)
        ▼
 docker compose up + VS Code "Attach to Running Container"
```

The skills **generate code from prebuilt, tested templates and scripts**. Claude does not write the code from scratch. Each `*-from-design` skill copies a finished app template, splits the design system's CSS into the app's component CSS, and writes a `design.config.json` with the brand values. A verify script then builds the app, runs its unit tests and checks every page in headless Chrome. Because the result comes from a template, it is the same every time.

Every generated app includes:

- the design system's components (buttons, forms, panels, tabs, modal, toast, dual list selector, board with swimlanes, charts, and more)
- a 10,000-row data table with search, paging and Norwegian (locale-aware) sorting
- three languages: Norwegian Bokmål (`nb`), Nynorsk (`nn`) and English (`en`), switchable at runtime
- form validation, a responsive layout and a mobile menu
- unit tests and a `README.md` with a developer guide (how to add, hide or remove a page)

## Requirements

- [Claude Code](https://docs.claude.com/en/docs/claude-code)
- Node.js 22 or newer (used by all scripts)
- Google Chrome or Microsoft Edge (headless, for extraction and verification). Without it, the `chrome-devtools` MCP server in `.mcp.json` is used as a fallback for extraction.
- For each framework, its toolchain: .NET 10 SDK (aspmvc, blazor), Rust (rustwasm; installed by the scaffold script), Docker (docker-frontend, create-rest-api, add-repository)

## Installing the skills

The skills live in [.claude/skills/](.claude/skills/), so they work as soon as you start Claude Code in this folder.

To use them in other projects, copy them to your user skills folder (`~/.claude/skills`):

```bash
./install-skills.sh                                   # all skills
./install-skills.sh react-from-design vue-from-design # only some
./install-skills.sh --target /path/to/project/.claude/skills
./install-skills.sh --dry-run                         # show what would change
```

On Windows, use `install-skills.bat` with the same arguments. Each skill folder in the target is replaced, and build output and caches are not copied. Restart Claude Code afterwards.

## Using a skill

Ask Claude in plain language, and it picks the right skill from its description:

> Make a design system from https://uc.no
>
> Create a Vue app from design-systems/uc-no
>
> Make a PowerPoint template from the uc-no design system

You can also call a skill by name with a slash command, for example `/creating-design-system https://uc.no`.

You can also run the scripts yourself:

```bash
D=.claude/skills/creating-design-system/scripts
node $D/extract.mjs https://uc.no design-systems/uc-no
node $D/build.mjs design-systems/uc-no && node $D/validate.mjs design-systems/uc-no

S=.claude/skills/react-from-design/scripts
node $S/scaffold.mjs design-systems/uc-no react-apps/uc-no --install
node $S/verify.mjs react-apps/uc-no
```

---

## Skills

The skills are listed by group in [Skills at a glance](#skills-at-a-glance) at the top. Details for each skill follow.

### creating-design-system

Creates a design system as **one self-contained HTML file**: tokens, a Bootstrap-style grid, components and a documentation page. It can match the colours, fonts, menu and logo of an existing website.

- **Input:** a URL, or nothing (then Claude picks a palette and fonts)
- **Output:** `design-systems/<slug>/` with `index.html`, `tokens.json`, the logo and screenshots
- **How it works:** `extract.mjs` opens the site in headless Chrome, reads the computed styles, hovers the menu, fetches the logo and writes a draft `tokens.json`. Claude reviews the draft against the screenshot and corrects it. `build.mjs` builds the page and `validate.mjs` checks it, including colour contrast.
- **Ask:** "Make a design system from https://example.com"

### The `*-from-design` app skills

All eight framework skills work the same way:

1. **Scaffold:** `node .claude/skills/<skill>/scripts/scaffold.mjs design-systems/<slug> <out-dir> --install`
2. **Verify:** `node .claude/skills/<skill>/scripts/verify.mjs <out-dir>`. It builds the app, runs the tests and opens every route in headless Chrome. It checks the theme, the table and its sorting, language switching, forms, the dual list, the board, the mobile menu, horizontal scroll and console errors. It also takes screenshots (`_check-home.png`, `_check-panels.png`). The app is done when there are no `FAIL` lines.
3. **Adjust:** brand values go in `design.config.json`, and brand-only CSS goes in `theme.css`. Don't edit the generated component CSS, because the next scaffold overwrites it.

Most of them can also build pages from a **Swagger/OpenAPI URL**: forms and tables that call the API's endpoints. If the target folder has a `docker-compose.yml`, the app is created in `./workspace-frontend` and added to the compose file.

Each skill's `references/spec.md` lists every requirement and where it is implemented.

#### react-from-design
React + Vite + TypeScript, Redux Toolkit, React Router, react-i18next, Vitest.
Output: `react-apps/<slug>/`. Run with `npm run dev`.

#### vue-from-design
Vue 3 (Composition API, `<script setup>`) + Vite + TypeScript, Pinia, Vue Router, i18next, Vitest.
Output: `vue-apps/<slug>/`. Run with `npm run dev`.

#### svelte-from-design
Svelte 5 (runes) + Vite + TypeScript, rune stores, i18next, Vitest.
Output: `svelte-apps/<slug>/`. Run with `npm run dev`.

#### angular-from-design
Angular 21: standalone components, signals, zoneless, Angular Router, i18next, Vitest.
Output: `angular-apps/<slug>/`. Run with `npm start` (http://localhost:4200).

#### elm-from-design
Elm 0.19 `Browser.application` + Vite (vite-plugin-elm), store modules, JSON i18n, elm-test.
Output: `elm-apps/<slug>/`. Run with `npm run dev`.

#### rustwasm-from-design
Rust + WebAssembly with Yew, Trunk, yew-router, reducer stores, JSON i18n, wasm-bindgen-test. `--install` installs the pinned Rust toolchain, the wasm target and Trunk, and it does not change your default toolchain.
Output: `rust-apps/<slug>/`. Run with `trunk serve --open`.

#### aspmvc-from-design
ASP.NET Core MVC on .NET 10: Razor views and tag helpers (`<ds-button>`, `<ds-data-table>`, …), server-side table, forms and i18n, vanilla JS as progressive enhancement, xUnit. Without a local .NET 10 SDK, the scripts build and test in Docker automatically.
Output: `aspmvc-apps/<slug>/`. Run with `dotnet watch --project src` (or F5 in VS Code).

#### blazor-from-design
Blazor WebAssembly on .NET 10 (standalone): Razor components, C# stores, JSON i18n, bUnit + xUnit. Needs the .NET 10 SDK (`--docker` is a fallback).
Output: `blazor-apps/<slug>/`. Run with `dotnet watch --project src` (or F5 in VS Code).

### powerpoint-from-design

Creates a 16:9 PowerPoint template (`.pptx`) in the brand's colours, fonts and logo. It has real slide layouts with placeholders: Title, Section, Title + Content, Two columns, Three cards and Closing. You can also generate a whole presentation from an outline JSON file.

```bash
S=.claude/skills/powerpoint-from-design/scripts
npm install --prefix $S                                     # once
node $S/build.mjs design-systems/<slug> [out.pptx] [--no-samples] [--content=outline.json]
```

Output: `design-systems/<slug>/<slug>-template.pptx`. PowerPoint does not embed fonts, so the brand fonts must be installed on the machine that opens the file.

### docker-frontend

Adds a **development-only** Docker setup to an existing frontend app (React, Vite, Angular, Node, .NET, Rust, …). You start it with `docker compose up` and open it in VS Code with **Dev Containers: Attach to Running Container**. The project is mounted at `/workspace-frontend`. All build output and caches go to one named volume, so nothing leaks into the host folder. The skill also writes `.vscode/` tasks, attach-style debug configs and recommended extensions, and documents everything in the README.

- **Ask:** "Dockerize react-apps/uc-no"

### create-rest-api

Generates a REST API project with a layered architecture (API → business → data). **It works with any programming language** (for example C#, Java, TypeScript, Python or Go) **and any SQL database server** (for example SQL Server, PostgreSQL, MySQL/MariaDB or Oracle). You choose both when the skill starts. It uses hand-written SQL with a Dapper-style mapper, JWT-secured endpoints and Swagger. Users and roles are compatible with ASP.NET Core Identity, with login lockout, and only administrators can manage users. The skill sets up a Docker dev environment with the database in `docker-compose`, a `.env` file for secrets, VS Code debugging attached to the container, and `.http` files for testing. Claude also asks for the table specifications (Markdown or SQL, see [spec/](spec/) for examples) and the project name.

- **Ask:** "Create a REST API" (or `/create-rest-api`)

### add-repository

Adds new tables to a project made by create-rest-api. It works with whatever language and SQL database the project uses, and detects both automatically. It reads the table specs (`.md` or `.sql`) and creates models, repositories and Swagger entries. If there is a frontend, it adds pages for the new tables. Then it seeds the tables. Everything builds inside the Docker container.

- **Ask:** "Add repositories for spec/uc_order.md and spec/uc_order_item.md"

### create3d-graph

Builds an interactive **3D map of an application and its database**: frontend pages → API endpoints → service methods → DB queries → tables, views and procedures. The extractor works on common stacks (React, Vue, Angular, Svelte, Next, Nuxt; ASP.NET, Spring, Express/NestJS, FastAPI/Flask/Django, Go, Laravel, Rails; raw SQL and the common ORMs). It needs no npm install.

```bash
node .claude/skills/create3d-graph/scripts/extract.mjs <projectRoot> [--out <dir>] [--name "<title>"]
```

Output: `<projectRoot>/graph3d/graph.json` and `index.html`. Open `index.html` in a browser; it needs internet access for the 3D library. Click a node to trace everything it reaches. Use `graph3d.overrides.json` to fix anything the extractor missed. `scripts/selftest.mjs` tests the extractor against the fixture apps.

- **Ask:** "Make a 3D graph of this application"

---

## Repository layout

```
.claude/skills/<skill>/
  SKILL.md          instructions Claude reads when the skill is used
  scripts/          scaffold / verify / extract / build scripts (Node)
  template/         prebuilt, tested app (framework skills)
  assets/           shared CSS/JS/HTML (creating-design-system)
  references/       spec.md and other reference docs, read when needed
spec/               sample table specifications for create-rest-api / add-repository
Oppgaver/           the original assignment
install-skills.*    copy the skills to ~/.claude/skills
```

Generated output (`design-systems/`, `react-apps/`, `vue-apps/`, `svelte-apps/`, `angular-apps/`, `elm-apps/`, `rust-apps/`, `aspmvc-apps/`, `blazor-apps/`) is ignored by git.

## Developing the skills

- Change a template only to fix a bug or add something every app should get. Afterwards, refresh the template's default CSS and config with `node .claude/skills/<skill>/scripts/scaffold.mjs design-systems/<any> .claude/skills/<skill>/template`, then scaffold and verify one app.
- `scripts/lib/cdp.mjs` is copied, byte for byte, into every skill that drives Chrome, so that each skill is self-contained. If you change it, copy the change to all of them.
- i18n texts always change in all three languages (`nb`, `nn`, `en`).
- [CLAUDE.md](CLAUDE.md) has more detail for working on this repo with Claude Code.
