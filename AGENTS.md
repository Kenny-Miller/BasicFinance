# BasicFinance — Agent Instructions

## Architecture

.NET 11 Aspire app with an Angular 21 SPA (`src/BasicFinance.Client`). `BasicFinance.AppHost` orchestrates everything (entry point `AppHost.cs`) and provisions PostgreSQL, Keycloak and RabbitMQ. `BasicFinance.MigrationWorker` applies EF Core migrations on startup. Service discovery names live in `BasicFinance.SharedServiceDefaults/ServiceDiscoveryNames.cs`.

## Developer Commands

```powershell
dotnet run --project src/BasicFinance.AppHost   # full stack; needs user-secrets for DB, Keycloak, Google service account path
dotnet build
vp check                                        # format check + lint + type check (repo root)
vp fmt                                          # write formatting
```

- `vp <name>` runs a Vite+ built-in; `vp run <name>` runs a `package.json` script or `vite.config.ts` task. Run TS scripts with `vpx <file>`, not `tsx`/`ts-node`.
- Git hooks (`.vite-hooks/`): `pre-commit` runs `vp staged`; `pre-push` runs the .NET unit tests and/or client unit tests when the pushed changes touch those areas.
- Client: `npm run test:unit` (headless Vitest with coverage) and `npm run gen:api` from `src/BasicFinance.Client`.
- .NET test conventions: see `tests/AGENTS.md`.

## Environment Gotchas

- **Client config at runtime**: The Angular app fetches `/environment-config.json` on boot. In dev, `proxy.conf.ts` intercepts this and serves from `environment-config-data.ts`. In prod, `postbuild` script writes the JSON to `dist/`.
- **Proxy target**: The Angular proxy reads `services__api__https__0` or `services__api__http__0` env vars (Aspire convention). Standalone dev mode has no proxy — API calls go direct.
- **OAuth issuer**: Hardcoded to `https://localhost:8080/realms/basic-hub` in `src/BasicFinance.Client/src/app/core/auth/auth.config.ts`.
- **Google credentials**: `GOOGLE_APPLICATION_CREDENTIALS` env var must point to a service account JSON file for both Api and DataProcessor.
- **EF Core migrations**: Located in `src/BasicFinance.Infrastructure/Migrations/`. Scaffold from that project directory.
- **Wolverine generated code**: Outside Development, Wolverine loads pre-generated handlers from `Internal/Generated/` of Api and DataProcessor and fails at startup if any are missing. The folder is git-ignored, so every deployment must generate it before `dotnet publish`: delete the folder, then run `dotnet run --no-launch-profile -- codegen write` from the project directory with `ASPNETCORE_ENVIRONMENT=Development`. Do the same to run a Release build outside Development locally. Development and the tests generate handlers at runtime and don't need it. Only Release builds compile the folder, so delete a stale local copy if it breaks one. Never hand-edit it.
- **System data**: `src/BasicFinance.Infrastructure/Seeding/SystemData.cs` is what the lookup tables (account types, transaction types, category kinds, categories) and institutions must contain. MigrationWorker applies it on every `MigrateAsync` through `UseAsyncSeeding`, so change live system data there; a migration is only needed for schema changes. Rows not listed are deactivated.

## Conventions

### C#

- NuGet versions go in `Directory.Packages.props` (central package management), never in a `.csproj`.
- API routes: kebab-case segments, no trailing slashes, camelCase path params.
- API endpoints: one class per endpoint directly in `Features/<Feature>/`, with a class name unique across the API. `EndpointNamingPolicy` publishes the class name as the OpenAPI `operationId` (which names the generated client function) and the last namespace segment as the tag. All Wolverine endpoints require authorization, so don't add `[Authorize]`; use `[AllowAnonymous]` to opt out.

### Angular

- UI components live in `libs/ui` (spartan-ng helm layer). Import per module as `@spartan-ng/helm/<module>`. App code uses the helm layer only; `@spartan-ng/brain` and `@angular/cdk` are internal to `libs/ui`.
- Feature code lives in `features/<domain>/`; shared data-access services live in `core/data-access/` as `*-client.ts` facades over the generated OpenAPI client.
- Never hand-edit `core/api/generated/` — regenerate via `npm run gen:api` from `contracts/openapi.json`. `openapi-ts.config.ts` is pinned (`responseStyle: 'fields'`, `throwOnError: true`, no extra plugins) so `gen:api` must produce no diff against committed output.
- `core/api/generated/` imports are confined to `core/`: feature code only imports the data-access facades, which may re-export (and alias) generated types.
- All component CSS files are intentionally left empty. Styling is applied via Tailwind CSS v4 utility classes inline in templates.
- Pure helpers (no `this`, no injected state) are non-exported `function`s at module level in the file that uses them, not `private static` or private methods. Helpers that need `this` stay `private` methods. Move a helper to `shared/data/` only when it is reused or tested on its own.
- Component member access (per the Angular style guide): inputs, outputs, models and anything a parent calls are public; members only the template uses are `protected`; members only the class uses are `private`. Fields are `readonly` unless they are reassigned. No `_` prefix on private members. Specs test `protected` members through the DOM, not by calling them. Convert existing components when you next touch them.

## Documentation

Project documentation lives in `DevDocuments/`: `Plans/`, `Tasks/`, `Inprogress/`, `Reviews/` and `Archive/`.
