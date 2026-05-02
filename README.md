# Team Task Manager (Frontend)

Next.js (JavaScript) + Tailwind CSS frontend for a simple team task manager.

## Backend

Default backend (Railway):

- https://task-manager-backend-production-2217.up.railway.app

The app calls backend endpoints via same-origin paths like `/api/tasks`. Next.js rewrites proxy those requests to the backend.

## Features

- Authentication: `/login`, `/signup`
- Dashboard: `/dashboard` (task counts + overdue)
- Projects: `/projects` (list + create)
- Tasks: `/tasks` (list + create + update status + delete)
- Users (Admin-only): `/users`
- API Docs: `/api-docs` (Swagger UI)

## OpenAPI / Swagger

- OpenAPI spec source: `swagger.js`
- Served as JSON at: `/openapi.json`

## Running locally

1) Install dependencies

```bash
npm install
```

2) Configure backend (optional)

```bash
copy .env.example .env.local
```

Edit `.env.local` if you want to point at a different backend:

```bash
NEXT_PUBLIC_API_BASE_URL=https://your-backend.example.com
```

3) Start dev server

```bash
npm run dev
```

Open http://localhost:3000

## Production build

```bash
npm run build
npm start
```
