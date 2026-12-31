# AGENTS.md

## Project overview
- Monorepo with two apps:
- `backend/`: Laravel API (PHP 8.4, Laravel 13, Passport 13 auth guard).
- `frontend-new/`: React app (Vite, MUI, TypeScript). The old Angular `frontend/` has been removed.
- Primary domain: task/workspace management with boards, board lists, tasks, knowledgebase, and workspace invites.

## Quick start (local development)

See [setup.md](setup.md) for the full setup procedure, existing database preservation, and verification steps.

### Option 1: Docker Compose (Recommended)
```bash
cp .env.example .env   # optional: change host ports if they clash with other projects
docker compose up -d
cd frontend-new && npm install && npm run dev
# Backend: http://localhost:8004      (BACKEND_PORT)
# Frontend: http://localhost:5174     (FRONTEND_PORT)
# Database: MySQL on localhost:3312   (DB_FORWARD_PORT)
# Mailhog UI: http://localhost:8026   (MAILHOG_PORT)
```

Host ports live in the repo-root `.env` (template: `.env.example`). `docker-compose.yml` and
`frontend-new/vite.config.ts` both read it, so `FRONTEND_URL`, the Vite port and the default
`VITE_API_URL` stay in sync. Vite uses `strictPort`, so a busy port fails loudly instead of drifting.

The backend container entrypoint installs Composer deps, generates the app key, runs migrations
and creates Passport keys and a personal access client when missing. The DB starts empty; seed it with
`docker compose exec backend php artisan migrate:fresh --seed` (log in as `dev@get-it-done.test` / `password`).
Seeders live in `backend/database/seeders/Dev*Seeder.php`; extend them when adding features so new
flows have data to test against. `DatabaseSeeder` refuses to run if any users exist (live runs with
`APP_ENV=local`, so an environment check alone would not protect it).

### Option 2: Manual Setup

#### Backend (`backend/`)
1. `composer install`
2. `cp .env.example .env`
3. Configure DB/mail in `.env` (or use docker-compose defaults)
4. `php artisan key:generate`
5. `php artisan migrate` (or `php artisan migrate:fresh --seed` for a reset)
6. `php artisan passport:install`
7. `php artisan serve` (default `http://127.0.0.1:8000`)

Common backend commands:
- `php artisan test` (see "Backend tests" below)
- `php artisan route:list`
- `php artisan migrate`
- `php artisan db:seed`

#### Frontend - React (`frontend-new/`)
1. `npm install`
2. Optional: `cp .env.example .env` and set `VITE_API_URL` (defaults to `http://localhost:$BACKEND_PORT`)
3. `npm run dev` (serves `http://localhost:$FRONTEND_PORT`, default 5174)

Common frontend-new commands:
- `npm run dev`
- `npm run build`
- `npm run lint`

### Backend tests
Tests use a dedicated `backend_test` database (created by `docker/mysql/init/`), never the dev DB.
```bash
cp backend/.env.testing.example backend/.env.testing
docker compose exec backend php artisan key:generate --env=testing
docker compose exec backend php artisan test
```
`.env.testing.example` targets the `db` service (`db:3306`) for in-container runs. Only switch to
`127.0.0.1:$DB_FORWARD_PORT` if you run tests from the host.

## Architecture notes

### Backend conventions
- Routes live in `backend/routes/api.php` and are mostly under `auth:api`.
- Main flow is controller -> service class in `app/Core/Services/*` -> models/resources.
- UUID route keys are used heavily (`{workspace:uuid}`, `{board:uuid}`, etc.).
- API resources are in `app/Http/Resources/*`.
- Request validation classes are in `app/Http/Requests/*`.

### Frontend conventions

#### React Frontend (`frontend-new/`)
**Status**: The only frontend. All features and fixes target this app.

Structure:
- `src/api/` — Axios instance and request/response interceptors (auth headers, error handling, xdebug flags)
- `src/auth/` — Auth context and login/logout logic
- `src/pages/` — Page components (one file per route)
- `src/components/` — Shared UI components (forms, dialogs, layouts)
- `src/services/` — API service functions (boardService, workspaceService, etc.)
- `src/types/` — TypeScript interfaces
- `src/theme/` — MUI theme configuration
- `src/app/` — App bootstrap and router setup

Key patterns:
- Environment-based API URL: `VITE_API_URL` env variable (defaults to `http://localhost:8004`)
- Path alias `@/` resolves to `src/`
- Request/response handling in `src/api/api.ts` includes:
  - Bearer token injection from localStorage
  - `_method` header spoofing for `PUT`, `PATCH`, `DELETE` (Laravel compatibility)
  - Debug param injection when `VITE_API_DEBUG` is enabled
  - 401 error handling (clears token and dispatches `auth:unauthorized` event)
- Token stored in localStorage as `loggedInUser`
- User data stored in localStorage as `userData`

### Task features
- Task history, assignment notices and recurrence hang off `TaskObserver`, so save tasks through Eloquent (not query-builder updates).
- Listings use the `Task` scopes `accessibleTo`, `active` (hides archived tasks and boards), `done`/`notDone` and `forListing`. New task lists should use them.
- Archiving (`archived_at`) is the non-destructive way to hide work; it is separate from soft delete.
- Comment and assignment notices go to the `notifications` table and by email (`email_notifications` preference). Nothing needs a queue or cron.

### MCP connector (AI assistants)
- `POST /mcp` serves Claude, ChatGPT and other MCP clients. Server and tools are in `backend/app/Mcp/`, routes in `backend/routes/ai.php`.
- Sign-in is Passport OAuth: browser pages in `backend/routes/oauth.php`, approval view in `resources/views/mcp/`.
- Every tool must check workspace access through `GetItDoneTool`. Add new tools to `GetItDoneServer`, with annotations and tests.
- Connector sign-in must keep the same rules as `LoginService` (two-factor, temporary passwords).
- Connector tokens are refused by the REST API (`RejectConnectorTokens`); only the offered tools are reachable.
- Allowed OAuth redirect addresses are listed in `backend/config/mcp.php`.

## Integration expectations
- Frontend expects backend API base URL from environment config:
  - `VITE_API_URL` (Vite environment variable; defaults to `http://localhost:$BACKEND_PORT`, else `:8004`)
- Backend CORS is currently permissive (`allowed_origins = ['*']`)
- Auth guard for API is Passport (`config/auth.php` -> `guards.api.driver = passport`)
- Request method spoofing: Frontend injects `_method` header for `PUT`, `PATCH`, `DELETE` requests (required for Laravel compatibility)
- Debug support: When `VITE_API_DEBUG` is enabled, frontend adds `XDEBUG_SESSION_START=PHPSTORM` query param

## Legacy/maintenance context
- Root `README.md` is older and still useful for high-level feature intent.
- `backend/README.md` is mostly framework boilerplate plus backend test notes.
- The Angular `frontend/` was removed in commit `2946c3c`; use git history if you need to check old behaviour.
- Known issues listed in root README:
- knowledgebase sharing permissions
- task assignment behavior
- user verification gaps

## Working guidance for future agents
- Prefer minimal, targeted edits and avoid broad refactors unless requested.
- Preserve existing module/service patterns in both backend and frontend.
- When changing API contracts, update all affected layers:
  - Laravel request/resource/controller/service
  - Frontend consumers in `frontend-new`
- Add or update tests when behavior changes:
  - Backend tests in `backend/tests/`
  - Frontend component/service tests where practical
- If local URLs differ from defaults, align both sides:
  - repo-root `.env` host ports (`BACKEND_PORT`, `FRONTEND_PORT`, `DB_FORWARD_PORT`, `MAILHOG_PORT`)
  - backend `.env` (`APP_URL`, `API_URL`) when running outside Docker
  - `frontend-new/.env` `VITE_API_URL` only if the API is not on `localhost:$BACKEND_PORT`
- **Error handling**: Use the `notifyError` service in `frontend-new/src/services/toastService.ts` for user-facing error messages
- **Avoid browser dialogs**: Do not use `window.confirm` or `window.alert` in React app; use the `ConfirmDialog` component in `frontend-new/src/components/`

## React frontend notes (`frontend-new/`)

### Status
The Angular app has been removed and `frontend-new/` is the only frontend. `REACT_MIGRATION.md` is kept as a record of the migration plan.

### Project setup
- **Build tool**: Vite (fast dev server and optimized builds)
- **UI framework**: Material-UI (MUI v9)
- **Form handling**: react-hook-form (lightweight form state)
- **HTTP client**: axios with custom interceptors in `src/api/api.ts`
- **Router**: react-router-dom v7
- **TypeScript**: strict mode, path aliases (`@/` → `src/`)

### Folder structure and patterns
- `src/api/` — Axios instance with shared interceptors (token injection, method spoofing, error handling)
- `src/auth/` — Auth context (create/implement as needed)
- `src/pages/` — Page-level components, one file per route (e.g., `DashboardPage.tsx`, `BoardsPage.tsx`)
- `src/components/` — Reusable UI components and layout shells:
  - `AppShell.tsx` — Main authenticated layout with sidebar
  - `ConfirmDialog.tsx` — Reusable confirmation modal (use instead of `window.confirm`)
  - `ToastProvider.tsx` — Toast/snackbar notification provider
  - `ProtectedRoute.tsx`, `PublicOnlyRoute.tsx` — Route guards
  - `FormCard.tsx`, `FormActions.tsx` — Common form patterns
  - Subdirs like `boards/` and `workspaces/` for feature-specific components
- `src/services/` — API service functions grouped by feature (e.g., `boardService.ts`, `workspaceService.ts`)
- `src/types/` — Shared TypeScript interfaces
- `src/theme/` — MUI theme customization
- `src/app/` — App bootstrap and router setup

### API and authentication patterns
- **Token storage**: `localStorage.getItem('loggedInUser')` for bearer token
- **User data**: `localStorage.getItem('userData')` for current user info
- **Request interceptors** auto-inject:
  - `Authorization: Bearer <token>` header
  - `_method` header for PUT/PATCH/DELETE (Laravel requirement)
  - `XDEBUG_SESSION_START=PHPSTORM` when `VITE_API_DEBUG=true`
- **Response interceptors** handle:
  - 401 errors: clear token, remove user data, dispatch `auth:unauthorized` event
  - Other errors: extract message from `response.data.message` and call `notifyError()`
- **API base URL**: `VITE_API_URL` env variable (defaults to `http://localhost:8004`)

- **Feedback:** "Send feedback" in the menu stores a row and emails `SUPPORT_EMAIL` after the reply, if that is set. Read it with
  `php artisan feedback:list`. Each person can send 20 an hour, and the page is saved without anything after `?`.

### Key conventions for new features
- **Pages stay focused**: Page components should orchestrate layout and composition, not contain complex logic. Extract feature logic to services and sub-components.
- **Services for API calls**: Keep axios calls in `src/services/` (e.g., `boardService.fetchBoards()`) rather than inline in components.
- **No external confirmation dialogs**: Always import and use `ConfirmDialog` from `src/components/` instead of `window.confirm`.
- **Toast notifications**: Import `notifyError()` from `src/services/toastService.ts` for error messages; expand as needed for success/warning patterns.
- **Form validation**: Use react-hook-form for all forms; reference existing form patterns in current pages.
- **MUI styling**: Use `sx` prop and theme tokens from `src/theme/` rather than inline CSS or external stylesheets.

### Checklist for each feature
1. Define routes in the app router
2. Create API service functions (e.g., `boardService.ts`)
3. Build list/index page
4. Build create/edit forms and pages
5. Build detail page (if applicable)
6. Build modals/dialogs for sub-flows
7. Test auth guards and error handling
8. Verify API contract compatibility with backend

### Common pitfalls to avoid
- Do not introduce `@tanstack/react-query` without explicit request and clear justification
- Do not dump component logic into page files; create smaller components in `src/components/`
- Do not use class-based components; stick to functional components with hooks
- Do not create new global state libraries; use context or local state for now
- Do not override MUI theme defaults without consulting existing theme (`src/theme/`)
