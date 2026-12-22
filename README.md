# Get It Done

Get It Done is a task and workspace management app for individuals and teams. Organise work on drag-and-drop boards, collaborate on tasks, and keep shared documentation in workspace knowledgebases.

## Features

- Create and manage personal or shared workspaces, with member management and email invitations.
- Create boards and custom lists, reorder tasks, and reuse board templates.
- Assign tasks to workspace members, set and filter task priorities, estimate work with story points, and add descriptions, comments, or file and image attachments.
- View assigned and recently updated tasks on the dashboard, with configurable completed-task visibility.
- Organise notes and knowledgebases into nested categories with Markdown content.
- Register and verify email addresses, reset passwords, manage active sessions, and optionally enable authenticator-app two-factor authentication.
- Personalise appearance, density, timezone, and landing page preferences.

## Technology

| Layer | Stack |
| --- | --- |
| API | PHP 8.4, Laravel 13, Passport, Spatie Laravel Permission |
| Frontend | React, TypeScript, Vite, Material UI, React Router, react-hook-form, dnd-kit |
| Development services | Docker Compose, MySQL 8, MailHog |

The React app is in `frontend-new/` and the Laravel API is in `backend/`.

## Getting started

See the [local setup guide](setup.md) for prerequisites, port configuration, safe database setup, and troubleshooting. For a new checkout:

```bash
cp .env.example .env
docker compose up -d --build
```

The backend installs Composer dependencies, generates keys, and runs migrations on first startup. In a separate terminal:

```bash
cd frontend-new
npm ci
npm run dev
```

| Service | Default address |
| --- | --- |
| App | http://localhost:5173 |
| API | http://localhost:8000 |
| MySQL | 127.0.0.1:3307 |
| MailHog | http://localhost:8026 |

For an empty local database, load the development dataset from the repository root:

```bash
docker compose exec backend php artisan db:seed
```

Sign in with `dev@get-it-done.test` and password `password`. The seed includes multiple users and shared workspaces, board templates, tasks, comments, attachments, and knowledgebase articles. The seeder refuses to run when existing users are present. See [setup.md](setup.md) before resetting or switching databases.

### Tests

```bash
cp backend/.env.testing.example backend/.env.testing
docker compose exec backend php artisan key:generate --env=testing
docker compose exec backend php artisan test
cd frontend-new
npm run build
npm run lint
```

Backend tests use the dedicated `backend_test` database. Local outgoing email is captured by MailHog.

## Account security

Two-factor authentication is optional and can be enabled from **Settings → Security**. Scan the QR code with a TOTP-compatible authenticator app, confirm the six-digit code, and save the single-use recovery codes. Subsequent sign-ins require the password plus a fresh authenticator code or a recovery code. Two-factor settings require the current password, and disabling 2FA or replacing recovery codes also requires a valid second factor. Existing accounts start with 2FA disabled.

## Roadmap

- [x] Create workspaces, tasks, and notes
- [x] Invite users to a workspace
- [x] Verify new users' email addresses
- [x] Add support for files and images on tasks
- [x] Add optional authenticator-app two-factor authentication
- [x] Add task estimates (story points)
- [x] Add task priorities (Low, Normal, High, Urgent)
- [ ] Add task due dates
- [ ] Add files and images to knowledgebases
- [ ] Create events and a calendar
- [ ] Add user notifications via push, email, or both

### Previously reported bugs

- [x] Workspace knowledgebase sharing and access isolation
- [x] Task assignment and reassignment
- [x] Missing email verification for new users (verification emails and signed links are implemented, and verification is required to accept workspace invitations)

## Contributing

Contributions and issue reports are welcome. Please review [AGENTS.md](AGENTS.md) for project conventions and include relevant tests when submitting a pull request.

## Acknowledgments

- [Laravel](https://laravel.com/)
- [React](https://react.dev/)
- [Material UI](https://mui.com/)
