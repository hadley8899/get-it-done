# Local development setup

Use this guide when setting up a new checkout or returning to an existing installation. Read `AGENTS.md` for project conventions. The supported development stack is Laravel 13 / PHP 8.4 in Docker, MySQL 8, MailHog, and the React/Vite frontend running on the host.

## 1. Check the machine and existing data

```bash
node --version
npm --version
docker version
docker compose version
docker compose ps -a
docker volume ls --filter name=get-it-done
ss -ltn
```

Use Node 22.12+ or Node 24 LTS (Node 24.19.0 was tested). Docker Engine must be running and accessible to the current user. Host PHP and Composer are optional.

Preserve any existing `.env`, Laravel keys, and MySQL volumes. If a previous checkout used the same container names, inspect the old volume and bind mounts with `docker inspect get-it-done-db` and `docker inspect get-it-done-backend`. Do not reset a database with existing users. If fresh demo data is needed, choose an unused volume name in the root `.env`:

```dotenv
MYSQL_VOLUME_NAME=get-it-done_mysql_data_seeded
```

This directs Compose to a new database volume. The existing volume stays available. Check that the chosen volume name is unused before setting it.

## 2. Configure local ports and start Docker

Run from the repository root:

```bash
[ -f .env ] || cp .env.example .env
[ -f backend/.env ] || cp backend/.env.example backend/.env
[ -f backend/.env.testing ] || cp backend/.env.testing.example backend/.env.testing
```

On Linux, set the root `.env` values `LOCAL_UID` and `LOCAL_GID` to your `id -u` and `id -g` output. This lets the container create Laravel files owned by your host user. Default ports are:

| Service | Address |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| MySQL | 127.0.0.1:3307 |
| MailHog | http://localhost:8026 |

The Compose services bind to loopback by default. Port overrides in root `.env` are shared with Vite. Leave the frontend's `VITE_API_URL` unset unless you need a different API URL.

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=50 backend
```

The entrypoint installs locked Composer dependencies at startup, creates the app key, runs migrations, generates Passport keys and creates a personal access client when needed. Wait for `Server running` in the backend log. If an old container refers to a removed Docker network or moved checkout, `docker compose up -d --force-recreate` recreates the containers and retains named data volumes. Preserve the Laravel app key when reusing an existing database because it encrypts authenticator setup secrets for accounts with two-factor authentication enabled.

The backend needs `artisan serve --no-reload` (already set in the Docker entrypoint) so the HTTP subprocess inherits Compose's database connection and URL variables. After environment changes, recreate the backend container. The API routes are mounted at the server root (`/login`, `/workspaces`); `/api/login` and `/up` are absent.

## 3. Seed the development database

Check the active volume and count users before running the seeders:

```bash
docker inspect get-it-done-db --format '{{range .Mounts}}{{println .Name .Destination}}{{end}}'
docker compose exec db mysql -uget_it_done_user -p get_it_done -e 'SELECT COUNT(*) FROM users;'
```

The development MySQL password is `password`. If the database is empty, run:

```bash
docker compose exec backend php artisan db:seed --no-interaction
```

This is sufficient after startup migrations. The seeder refuses to run if any (including soft-deleted) users exist. An explicit `migrate:fresh --seed` drops all tables, so use it only after confirming the active database is disposable and a reset is intended. Keep existing volumes and never use `docker compose down -v` for a routine restart.

The seeds contain six users, five workspaces, 12 boards (one soft-deleted), 211 tasks, 16 knowledgebase articles, three board templates, invites, and four task attachments. The primary login is `dev@get-it-done.test` with password `password`; all seeded users have that password. Other seed accounts exercise shared memberships, isolation, pending invites, and unverified email.

For avatar/public file serving, create the relative public storage symlink when missing:

```bash
[ -e backend/public/storage ] || [ -L backend/public/storage ] || ln -s ../storage/app/public backend/public/storage
```

The relative link works in both the checkout and the container. Laravel's `storage:link --relative` requires an additional Symfony package in this project.

## 4. Start the frontend

In another terminal, from the repo root:

```bash
cd frontend-new
npm ci
npm run dev
```

Open http://localhost:5173 and sign in with the seeded login. Keep the Vite process running. For later restarts, `docker compose up -d` and `npm run dev` are normally enough. Stop the backend stack with `docker compose stop` and Vite with Ctrl+C.

## 5. Verification

```bash
docker compose exec backend php artisan migrate:status
docker compose exec backend php artisan route:list --path=login
docker compose exec backend php artisan key:generate --env=testing
docker compose exec backend php artisan test --compact
cd frontend-new
npm run build
npm run lint
```

The backend suite targets the dedicated `backend_test` database, which MySQL creates on initialization. Old volumes may predate `docker/mysql/init/`; verify the test database exists before running tests. The test suite includes a database safety check. Never point tests at the development database.

A successful `POST http://localhost:8000/login` with the seeded email/password and subsequent authenticated `GET /user/details` and `GET /workspaces` are the useful HTTP smoke tests. A 404 at the backend root is expected. A login 500 with database host `127.0.0.1` inside the container suggests the old entrypoint is still running; rebuild the backend and inspect its logs.

## Setup review (2026-12-22)

- The previous checkout left a database named `get-it-done_mysql_data` with 10 users. It was preserved. This checkout uses `get-it-done_mysql_data_seeded`, with all seeders completed.
- The Compose entrypoint now retains container environment variables during HTTP serving, and Vite uses `import.meta.dirname` to avoid its native config loader deprecation warning.
- Optional UID/GID configuration prevents root-owned generated files on Linux. If recovering a previously root-run local backend, inspect ownership first and use `docker compose exec -u 0 backend chown -R <uid>:<gid> vendor bootstrap/cache storage .phpunit.cache` for the generated paths that exist. Preserve the OAuth key permissions.
- The frontend production build succeeds, but warns of a 614 kB minified entry chunk. ESLint reports seven React Hooks errors in `AppShell`, `BoardSettingsDialog`, `BoardTemplatesPage`, and `KnowledgebaseCategoryPage`.
- `npm ci` reported zero vulnerabilities in the installed dependency set. Composer audit reported 44 advisories affecting 10 existing packages, including Symfony components, Guzzle and phpseclib. The new TOTP and QR-code packages had no advisories in that audit.
- The two-factor migration is applied. Optional authenticator enrollment, recovery codes, login verification and rate limiting are covered by backend tests and a browser smoke test. The final backend suite passed 101 tests and 525 assertions. Every seeded account has 2FA disabled initially.
- Live HTTP checks passed for the frontend and MailHog, seeded login, user details, workspace listing, board listing, task lists, knowledgebase categories, My Work and logout. The primary account sees its three accessible workspaces.
