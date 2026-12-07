---
name: create-rest-api
description: Generate a REST API project with a Docker-based development environment having layered architecture (API / business / data).
---

## steps


- step 1: Ask for what programming language to  use.
- step 2: Ask for what SQL database to use.
- step 3: Ask for the table specifications (markdown files or SQL scripts). Don't ask for the user and role tables: they are already specified in `assets/user.md` and `references/identity.md`.  
- step 4: Ask for the project name and location.
- step 5: Scaffold the project structure with layered architecture (API / business / data / utilities / tests). Requests will always go API -> business -> data.  Keep it simple, one project all layers together.
- step 6: Implement the data access layer with hand-written SQL and a Dapper-style mapper.
- step 7: Implement the business logic layer.
- step 8: Implement the API layer with JWT-secured endpoints and Swagger documentation.
- step 9: Configure Docker-based development environment with dev container and database in docker-compose. use .env for configuration values like API_PORT, passwords for administrator and user accounts, and other secrets etc.
- step 10: Set up VS Code with extensions, tasks, scripts, testing and debug configurations attached to the running container.
- step 11: Create and seed the database tables on startup, including the roles and sample users from `references/identity.md` and `assets/user.md`.
- step 12: Implement user authentication with ASP.NET Core Identity-compatible password hashes and login lockout. Read `assets/user.md` for the user table and `references/identity.md` for the password hash format (including the test vector), the role tables and the lockout flow. Verify the test vector passes before building on it.
- step 13: Only administrators can create or modify users. Use the roles and seed data in `references/identity.md`.
- step 14: Dockerize the application for development.  Temporary files and build artifacts should stay in in the container using mapped folders, no binaries should be visible outside container.  The container environment should be configured for VSCode build and debugging.  Files to be mapped should be in folder "workspace", and mapped to the corresponding locations inside the container.  Never build outside the container.
- step 15. Create HTTP files for testing the API endpoints.
- step 16: Test the REST API endpoints to ensure they work as expected. login as admin, create a user, confirm a non-admin gets 403, confirm lockout after 5 failures.
- step 17: i want to use Claude inside container for development and testing purposes, without logging in every time.
- step 18: when done, display how long it took.
