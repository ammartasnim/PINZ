# PINZ — Frontend

The Windows-XP-styled storefront web client for PINZ, built with React 19 + Vite.

## Tech Stack

- **React 19** + **Vite 8** (rolldown)
- **react-router-dom 7** — routing (client SPA; the server renders nothing)
- **Axios** — data layer against the Express API (`src/api/`)
- **supabase-js** — OAuth sign-in (Google / GitHub) via `src/lib/supabase.js`
- **socket.io-client** — live in-app notifications (bell) from the backend
- **xp.css** + **Tailwind CSS 4** — the XP "window chrome" look layered over utility styling
- **eslint** (`eslint-plugin-react-hooks` v7 incl. `purity` / `set-state-in-effect`)

## Getting Started

```bash
npm install
npm run dev
```

The app expects the backend at `http://localhost:5000` (see `VITE_API_BASE_URL`).
It is a client-side app — routes other than `/` depend on the backend for auth,
catalog, cart, checkout, and notifications.

## Environment Variables

Create a `.env` in this folder (copy the values from an existing working `.env`):

| Variable                    | Required | Default                          |
| --------------------------- | -------- | -------------------------------- |
| `VITE_API_BASE_URL`         | no       | `http://localhost:5000/api`      |
| `VITE_SUPABASE_URL`         | for OAuth| —                                |
| `VITE_SUPABASE_ANON_KEY`    | for OAuth| —                                |

`.env` is gitignored.

## Scripts

| Command          | Description                               |
| ---------------- | ----------------------------------------- |
| `npm run dev`    | Start the dev server (HMR)                |
| `npm run build`  | Production build into `dist/`             |
| `npm run preview`| Serve the production build locally        |
| `npm run lint`   | ESLint over `src/` (target: 0 problems)   |

## Project Structure

- `src/api/` — typed HTTP clients for every backend resource (`pinApi`, `cartApi`, `orderApi`, …)
- `src/context/` — React contexts: `AuthContext`, `CartContext`, `AudioContext`, `NotificationContext`
- `src/pages/` — route-level screens, incl. `src/pages/admin/` for the admin back-office
- `src/components/` — shared UI (`Navbar`, `TabButton`, `PinCard`, `LocationSelector`, …)
- `src/assets/` — the XP icon sprite / sound assets used by the desktop chrome
- `src/lib/` — supabase client, sound helpers, utilities

## Database

Schema and migrations live in `../backend/scripts/migrations/`
(`001_base_schema.sql` rebuilds an empty DB from scratch). See
`../audit-checklist.txt` for the verified full schema and architecture notes.