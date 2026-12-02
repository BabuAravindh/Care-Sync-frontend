# Doctor Appointment System — Frontend

A React (Vite) single-page app for the doctor appointment platform, with separate dashboards for three roles: **user** (patient), **doctor**, and **admin**. See the backend README for what each role can do and the full set of product decisions — this file covers running and building the frontend.

## Tech stack

React, Vite, `react-router-dom`, Tailwind CSS v4 (`@tailwindcss/vite`), plain `fetch` via a small shared API helper — no UI component library, no state-management library beyond React context (`AuthContext`, `SettingsContext`, `ToastContext`).

## Running the frontend

This app talks to the backend over HTTP — start the backend first (see `../backend/README.md`), including running its database seed step so an admin account exists.

1. **Install dependencies**
   ```
   npm install
   ```
2. **Configure environment.** Copy `.env.example` to `.env` and set:
   - `VITE_API_URL` — the backend's API base URL, e.g. `http://localhost:5000/api`.
   - `VITE_FILES_URL` — the backend's origin (no `/api`), used to build the public logo URL, e.g. `http://localhost:5000`.
3. **Start the dev server**
   ```
   npm run dev
   ```
   and open the printed local URL (Vite's default is `http://localhost:5173`). Make sure the backend's `CLIENT_URL` matches this origin, or CORS will reject requests.
4. **Log in.** Use the admin credentials from the backend's `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) to sign in as admin, or register a new account as a user or doctor from the login page.

Other scripts: `npm run build` (production build to `dist/`), `npm run preview` (serve that build locally), `npm run lint`.

## Notes

- The frontend never talks to Razorpay directly except to open its checkout widget with an order id and key id that the backend already created — the Razorpay key *secret* never reaches the browser.
- All times are entered and displayed in the browser's local time; the API only ever sends and receives UTC ISO strings (see the backend README's time-handling note).
- List pages are capped at 100 rows (no pagination) — this mirrors the backend's documented limitation.
