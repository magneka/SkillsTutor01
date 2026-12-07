---
name: add-repository
description: Adding a repository to a REST API project with a Docker-based development environment having layered architecture (API / business / data).
---

## steps

IMPORTANT: All compiling and building happens inside docker container.

- step 1: Find out what programming language are used in the project.
- step 2: Find out which SQL database are used in the project
- step 3: Find out what .md files or .sql file to use
- step 4: Create model files
- step 5: Create repository files
- step 6: Update swagger with new repositories
- Step 7: If there is a frontend project, add pages for new repositories
- step 7: Start container, run and seed tables