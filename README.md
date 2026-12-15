# Get It Done!

## Introduction
Our task management system is a powerful tool for teams to manage their tasks, stay organized, and collaborate more effectively. With our drag and drop board, you can easily move tasks between columns and update their status. Plus, our knowledgebases feature lets you store and access important information right in the app.

## Technologies Used
- **Backend:** Laravel 13 on PHP 8.4, with `laravel/passport` for API auth and `spatie/laravel-permission` for permissions
- **Frontend:** React + TypeScript (Vite), Material UI, React Router, react-hook-form, and `@dnd-kit` for drag and drop
- **Local services:** Docker Compose with MySQL 8 and Mailhog

## Getting started

### 1. Start the backend services
```bash
cp .env.example .env   # optional: change host ports if they clash with other projects
docker compose up -d
```
The backend container installs Composer dependencies, generates an app key, runs migrations and
sets up Passport on first boot. The database starts empty; see "Development data" below to seed it.

| Service | Default URL | Port variable in `.env` |
|---|---|---|
| API | http://localhost:8000 | `BACKEND_PORT` |
| MySQL | localhost:3307 | `DB_FORWARD_PORT` |
| Mailhog | http://localhost:8026 | `MAILHOG_PORT` |
| Frontend | http://localhost:5173 | `FRONTEND_PORT` |

### 2. Start the frontend
```bash
cd frontend-new
npm install
npm run dev
```
The Vite dev server reads `FRONTEND_PORT` and `BACKEND_PORT` from the repo-root `.env`, so the
frontend, its API URL and the backend's `FRONTEND_URL` stay in sync. Set `VITE_API_URL` in
`frontend-new/.env` only if the API lives somewhere else.

### Development data
Load realistic test data into your **local** database (wipes it first):
```bash
docker compose exec backend php artisan migrate:fresh --seed
```
Log in as `dev@get-it-done.test` / `password`. The seed covers owned, shared and invited
workspaces, an isolated workspace Dev must not see, nested knowledgebase categories, board
templates, comments, file attachments, a 160-task board and a soft-deleted board. Other users
(`alex@`, `sam@`, `jordan@`, `casey@`, unverified `riley@`, all `@get-it-done.test`) share the
same password. The seeder refuses to run on a database that already has users.

### Backend tests
Tests use a dedicated `backend_test` database, never your dev DB.
```bash
cp backend/.env.testing.example backend/.env.testing
docker compose exec backend php artisan key:generate --env=testing
docker compose exec backend php artisan test
```
See `backend/README.md` for more test notes.

Outgoing email is caught by Mailhog in local development.

## Features
- [x] Create workspaces
- [x] Create tasks
- [x] Create notes
- [ ] Create events

## Bugs
- [ ] The knowledgebase sharing is not working correctly, So users who have access to a workspace can't it
- [ ] Task assignment seems to be broken
- [ ] No verification on new users

## Planned features
- [ ] Create events
- [ ] Create a calendar
- [ ] Create notifications for users push/email/both
- [ ] Create a way to invite users to a workspace
- [ ] Create a way to verify new users
- [ ] Add more to tasks, such as due dates, priority, etc
- [ ] Add a way to add files and images to tasks
- [ ] Add a way to add files and images to knowledgebases
- [ ] Add 2fa

## Contributing
If you would like to contribute to this project please feel free to do so, I will try to review any pull requests as soon as possible

## Acknowledgments
- [Laravel](https://laravel.com/)
- [React](https://react.dev/)
- [Material UI](https://mui.com/)
