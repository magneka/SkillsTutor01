---
name: docker-frontend
description: Add a Docker development environment to an existing frontend app. Use when the user wants to dockerize, containerize, or develop and debug a frontend app in Docker using a VS Code dev container.
---

# Docker for a frontend app
This should dockerize any frontend application. 

Everything should only happen INSIDE vscode attaching to a running container.

This is for development and debugging, do not create any multistep dockerfiles for building or running production.

Keep it as simple as possible. The user always starts with `docker compose up`, then uses **Dev Containers: Attach to Running Container** in VS Code.

## Steps
0. **Project:** ask for wich procject 
1. **Detect:** Detect what kind of application we are running (react, vite, angular, node.js, c#, rust or other).
2. **Determine container:** find appropriate container for building, debugging and running the project. Prefer the official image (e.g. `node:22`).
3. **Determine mapping** Source files should be mapped into a container. All build, temp, and other otput should not bleed into the outer project when running in container.  When attaching to container, i want to find my project in /workspace-frontend
   - Use **as few named volumes as possible, ideally one** (e.g. `artifacts:/artifacts`). Point the toolchain's output and caches to that one folder with environment variables in the compose file, instead of mounting a volume over every `bin`/`obj`/`target` folder. Don't change the project files for this.
     - **.NET (8+):** `UseArtifactsOutput: "true"`, `ArtifactsPath: /artifacts`, `NUGET_PACKAGES: /artifacts/nuget`. Every project's `bin` and `obj` then goes to `/artifacts`. Tests that locate source files relative to their output folder must use a build-time path instead, for example an `AssemblyMetadata` attribute with `$(MSBuildThisFileDirectory)`.
     - **Rust:** `CARGO_TARGET_DIR: /artifacts/target`, `CARGO_HOME: /artifacts/cargo`.
     - **Node:** `node_modules` must sit inside the project, so it needs its own volume. Put build output and caches in the same volume where the tool allows it (e.g. Vite `--outDir`), or give `dist` its own volume.
   - A volume mounted inside the bind mount leaves an empty mount-point folder on the host. Another reason to redirect output instead.
4. **Create docker files:** create Docker compose for debugging and running. Create dockerfile only if neccessary.
   - `docker compose up` must install dependencies and start the dev server (e.g. `npm install && npm run dev -- --host 0.0.0.0`).
   - Run as root (no `user:`), so named volumes need no permission fixes.
   - No `.devcontainer/` folder; it is not used when attaching.
5. **Create vscode files:** Create all files neccessary to build, run, debug and neccessarry plugings in vscode inside the container (`.vscode/tasks.json`, `launch.json`, `extensions.json`). The dev server already runs from compose, so debug configs attach to it instead of starting it again.
6. **Add info of how to use** in README.md
7. **Verify:** `docker compose down -v && docker compose up -d`, check the app answers on the host, run tests and build with `docker compose exec`, and check no build output appeared in the host folder. Stop the containers when done.
