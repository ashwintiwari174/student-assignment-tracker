# Frontend — Student Assignment Tracker

React + Vite single-page app for the FastAPI Student Assignment Tracker backend.

## Stack

- React 18 + Vite 5, JavaScript (JSX)
- React Router 6, Tailwind CSS 3.4
- Axios (single instance in `src/services/api/http.js`)
- React Hook Form + Zod, Sonner toasts, date-fns, Recharts, Lucide icons

## Running

The Vite dev server proxies `/api` and `/health` to the backend. Start the API
first, then the frontend:

```powershell
# from the repository root
.\run-backend.ps1 -SeedDemo

# in another terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### One-command start

From the repository root (installs dependencies on first run):

```powershell
.\run-frontend.ps1
.\run-frontend.ps1 -Port 5174 -ProxyTarget http://localhost:8001
```

Or directly from the frontend folder:

```powershell
.\run.ps1
```

Demo accounts created by the seeder (`SEED_DEMO=1`):

| Role     | Email                          | Password |
| -------- | ------------------------------ | -------- |
| Lecturer | demo.lecturer@tracker.local    | demo123  |
| Student  | demo.student@tracker.local     | demo123  |

If the API runs on a different port, set `VITE_PROXY_TARGET`:

```powershell
$env:VITE_PROXY_TARGET="http://localhost:8001"; npm run dev
```

## Scripts

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Dev server with API proxy        |
| `npm run build`     | Production build to `dist/`      |
| `npm run preview`   | Preview the production build     |
| `.\run.ps1`         | Install-if-needed + dev server   |

## Structure

```text
src/
  app/            providers, router, layouts, navigation
  components/     ui atoms/molecules/organisms + shared guards
  features/       auth, assignments, submissions, grading,
                  student-dashboard, lecturer-dashboard, profile, students, lecturers
  hooks/          shared hooks (useAuth, useApiResource)
  services/api/   axios instance, endpoints, error normaliser
  utils/          cn, date + number formatters
```

Rules that keep the codebase consistent:

- Pages never import Axios; they use feature services.
- No mock data or hardcoded statistics — every number comes from the API.
- Only endpoints that exist in the backend are called.

## Notes on API constraints

- Auth is identity-only (no JWT); the session lives in `localStorage` and route
  guards are UI-level only.
- `POST /api/submissions` takes `assignment_id` as a query parameter.
- One submission per student per assignment; grades are final.
- No course, enrolment, notification, or password-change endpoints exist, so the
  UI does not invent them.