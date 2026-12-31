# Get It Done

Get It Done is a task and workspace management app for individuals and teams. Organise work on drag-and-drop boards, collaborate on tasks, and keep shared documentation in workspace knowledgebases.

## Features

- **Workspaces:** create personal or shared workspaces, manage members, and invite people by email.
- **Boards:** build boards from custom lists or reusable templates, drag tasks between lists, and filter by person, priority, label or overdue.
- **Tasks:** assign tasks, and add priorities, due dates, story points, labels, checklists, Markdown descriptions, comments, and file or image attachments. Each task has a reference, such as `ACME-42`, and a history of its changes.
- **Repeating and linked tasks:** repeat a task daily, weekly, fortnightly, monthly or yearly. The next one is created when the current one is finished. Link tasks as related or blocked.
- **My work and calendar:** see your assigned and recently updated tasks in one place, and tasks by due date on a calendar.
- **Search:** find tasks across all your workspaces. Press `/` to search and `c` to add a task from anywhere.
- **Archive:** hide finished tasks, lists or boards without deleting them.
- **Notices:** hear about assignments and comments in the app and by email. Emails can be turned off.
- **Knowledgebase:** keep Markdown pages in nested categories for each workspace.
- **AI assistants:** connect Claude, ChatGPT or another MCP client to work with your tasks. See [AI assistants](#ai-assistants).
- **Accounts:** verify email addresses, reset passwords, manage active sessions, and optionally turn on two-factor authentication.
- **Preferences:** choose the appearance, density, timezone, landing page, and which lists count as finished.
- **Feedback:** send feedback from the menu.

## Technology

| Layer | Stack |
| --- | --- |
| API | PHP 8.4, Laravel 13, Passport, Laravel MCP, Spatie Laravel Permission |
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
| App | http://localhost:5174 |
| API | http://localhost:8004 |
| MySQL | 127.0.0.1:3312 |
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

Two-factor authentication is optional and can be enabled from **Settings → Security**. Scan the QR code with a TOTP-compatible authenticator app, confirm the six-digit code, and save the single-use recovery codes. Subsequent sign-ins require the password plus a fresh authenticator code or a recovery code. Two-factor settings require the current password, and disabling 2FA or replacing recovery codes also requires a valid second factor. Two-factor authentication starts turned off.

## AI assistants

The API serves an [MCP](https://modelcontextprotocol.io/) connector at `/mcp`. Add that address in your assistant, such as `https://<your-api-address>/mcp`, then sign in and approve access in the browser.

An assistant can read boards, tasks and knowledgebase pages, search, create, update and move tasks, comment, tick checklist items, link tasks, and archive them. It only sees workspaces you can open, and it cannot delete anything.

Claude, ChatGPT and clients that sign in through `localhost` are allowed. To allow others, edit `backend/config/mcp.php`.

## Roadmap

- [ ] Add files and images to knowledgebases
- [ ] Add events to the calendar, which shows tasks by due date today
- [ ] Add push notifications

## Contributing

Contributions and issue reports are welcome. Please review [AGENTS.md](AGENTS.md) for project conventions and include relevant tests when submitting a pull request.

## Acknowledgments

- [Laravel](https://laravel.com/)
- [React](https://react.dev/)
- [Material UI](https://mui.com/)
