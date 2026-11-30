# PINZ

A Windows XP-styled online pin shop, built as a full-stack JavaScript app.

PINZ has a customer storefront (catalog, cart, checkout, orders) and an admin
back-office for pins, packs, tags, orders, payments, clients and contact
messages. The interface imitates a Windows XP desktop with a taskbar, windows
and icons.

## Features

- Catalog with search, tag filters and pin packs
- Guest cart in localStorage, account cart in PostgreSQL
- Checkout with delivery/payment options, order history and status emails
- Cookie-based JWT auth with refresh-token rotation; Google sign-in via Supabase
- Live in-app notifications over Socket.IO
- Admin dashboard and management screens for the whole store
- Sightengine moderation for custom-pin image uploads
- Local disk uploads or Supabase Storage, switchable with `STORAGE_DRIVER`

## Stack

- **Frontend:** React 19, Vite 8, React Router 7, Axios, Tailwind CSS 4, xp.css, socket.io-client
- **Backend:** Node.js, Express 5, PostgreSQL (`pg`), Supabase Auth, Socket.IO, Nodemailer, Multer, Groq SDK
- **Tooling:** ESLint, Nodemon

## Repository layout

- `backend/` — Express API: config, controllers, services, routes, migrations
- `frontend/` — Vite SPA: components, pages, contexts, API clients
- `.env.example`, `backend/.env.example`, `frontend/.env.example` — empty templates

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL with a `pinz` database
- A Supabase project only if you want Google sign-in

## Getting started

1. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. Copy the templates and fill in your own values locally:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   Copy root `.env.example` to `.env.local` only if using the Neon CLI.
3. Create the database schema (see `audit-checklist.txt` → DATABASE SCHEMA).
4. Start both servers in separate terminals:
   ```bash
   cd backend && npm run dev   # http://localhost:5000
   cd frontend && npm run dev  # http://localhost:5173
   ```
5. Verify with `GET http://localhost:5000/api/health` → `200`.

Local defaults to fill in: `NODE_ENV=development`, `PORT=5000`,
`DATABASE_URL=postgresql://<user>:<password>@localhost:5432/pinz`,
`STORAGE_DRIVER=local`, `VITE_API_BASE_URL=http://localhost:5000/api`.

Restart the backend after editing `.env` — dotenv is read once at startup.

## Environment variables

Never commit `.env`, `.env.local` or `.env.production`; they are gitignored.
Only the `.env.example` files are committed, and all their values are empty.

| Template | Purpose |
| --- | --- |
| `backend/.env.example` | API, database, JWT, SMTP, Supabase, storage, moderation, AI keys |
| `frontend/.env.example` | Vite `VITE_*` build-time variables |
| `.env.example` | Neon CLI database URLs |

## Commands

| Location | Command | Description |
| --- | --- | --- |
| `backend/` | `npm run dev` | API with Nodemon |
| `backend/` | `npm start` | API production start |
| `frontend/` | `npm run dev` | Vite dev server |
| `frontend/` | `npm run build` | Production build into `dist/` |
| `frontend/` | `npm run preview` | Serve the build locally |
| `frontend/` | `npm run lint` | ESLint |

## API

Groups under `/api/`: pins, packs, tags, users, cart, orders, payments, likes,
favorites, comments, notifications, preferences, contact and dashboard, plus
`GET /api/health`.

Uploaded files are served from `backend/uploads/` when `STORAGE_DRIVER=local`;
set it to `supabase` for hosted buckets. The Vite dev server proxies `/uploads`
to the backend.
