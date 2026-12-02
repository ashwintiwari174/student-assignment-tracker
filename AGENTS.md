# AGENTS.md — Student Assignment Tracker

Operational guide for AI coding agents and new contributors. Read this before
changing code. Keep it up to date when the layout, commands, or invariants
change.

---

## 1. What this project is

A full-stack academic assignment tracker:

- **Backend** — Python 3.10+ / FastAPI, layered as **API → Service → Repository → Storage**.
- **Frontend** — React 18 + Vite 5 single-page app.
- **Storage** — pluggable: in-memory, filesystem JSON, or **MongoDB Atlas**.
- **Patterns** — Factory, Simple Factory, Factory Method, Abstract Factory,
  Builder, Prototype, Singleton (see `backend/creational_patterns/`).

The repository is a **two-application monorepo**:

```text
student-assignment-tracker/
├── backend/                  # ALL Python, tests, config, .env
│   ├── api/                  # FastAPI app, routes, schemas, DI, seed
│   ├── services/             # Business rules
│   ├── repositories/         # in-memory / filesystem / MongoDB
│   ├── src/                  # Domain classes
│   ├── creational_patterns/  # Design-pattern implementations
│   ├── tests/                # pytest suite (unit + API + Mongo e2e)
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── .env.example          # committed template
│   └── .env                  # LOCAL SECRET — git-ignored
├── frontend/                 # React/Vite app
│   ├── src/
│   ├── package.json
│   └── .env.example
├── docs/                     # Architecture, diagrams, API docs, reflections
├── screenshots/              # CI/CD and release evidence
├── .github/workflows/ci.yml  # GitHub Actions
├── run-backend.ps1           # Root convenience wrapper
├── run-frontend.ps1
├── AGENTS.md                 # This file
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
└── LICENSE
```

Do **not** move backend code back to the repository root. Every Python import
assumes the backend directory is the working directory / import root.

---

## 2. Commands

All backend commands run **from `backend/`**.

### Backend setup

```powershell
cd backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env      # then fill in MONGODB_URI
```

### Run the API

```powershell
# From the repo root
.\run-backend.ps1 -SeedDemo

# Or manually from backend/
python -m uvicorn api.main:app --reload --port 8000
```

Useful URLs: `http://localhost:8000/docs`, `/redoc`, `/openapi.json`, `/health`.

### Run tests

```powershell
cd backend

# Fast, offline suite (in-memory backend)
python -m pytest -q

# Coverage
python -m pytest --cov=src --cov=creational_patterns --cov=repositories `
  --cov=services --cov=api --cov-report=term-missing

# Real MongoDB tests (throw-away databases, dropped afterwards)
$env:TEST_MONGODB_URI = "mongodb+srv://..."
python -m pytest tests/test_mongodb_integration.py tests/test_mongodb_e2e.py -v
```

Mongo tests are skipped automatically unless `TEST_MONGODB_URI` is set.
Never point `TEST_MONGODB_URI` at a database whose data you need.

### Frontend

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173, proxies /api and /health to :8000
npm run build      # must pass before considering work done
```

### Regenerate API docs

```powershell
# From the repo root; writes docs/api/openapi.{json,yaml}
python docs/export_openapi.py
```

---

## 3. Storage configuration

`backend/api/dependencies.py` selects the backend:

1. `STORAGE_BACKEND` = `MEMORY`, `FILESYSTEM`, or `DATABASE` when set.
2. Otherwise `DATABASE` if `MONGODB_URI` exists.
3. Otherwise `MEMORY`.

`backend/.env` is loaded by `python-dotenv`. It is **git-ignored** and must
never be committed. `backend/.env.example` is the committed template.

| Variable | Purpose |
|---|---|
| `STORAGE_BACKEND` | Force a storage backend |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB` | Database name (default `student_assignment_tracker`) |
| `MONGODB_TIMEOUT_MS` | Server-selection timeout (default 15000) |
| `CORS_ORIGINS` | Comma-separated allowed browser origins |
| `SEED_DEMO` | `1` seeds demo data at startup |

`/health` reports the **actual injected factory** backend (`memory`,
`filesystem`, or `database`).

---

## 4. Architecture and invariants

```text
HTTP request
  → api/routes/*.py         validate payload, map domain errors to HTTP
  → services/*.py           enforce business rules
  → repositories/*.py       persist/retrieve entities
  → storage backend
```

### Layer rules

- Routes must not import repository implementations or talk to Mongo directly.
- Services must not import FastAPI or raise `HTTPException`.
- Domain classes (`src/`) must not import `services/` or `api/`.
- All persistence goes through `RepositoryFactory`.
- Imports are absolute from the backend root: `from services.base import ...`,
  `from repositories.factory import RepositoryFactory`, `from src.course import Course`.

### Need a new endpoint?

1. Add/extend the domain method if required (`src/`).
2. Add business logic to the matching service.
3. Add any query method to `repositories/interfaces.py` **and every backend**
   (`inmemory`, `filesystem`, `database/mongodb.py`, plus stubs if applicable).
4. Add Pydantic schemas in `api/schemas.py`.
5. Add the route in `api/routes/`, register it in `api/main.py`.
6. Add tests (happy path + every error branch). If persistence changed, add a
   MongoDB test too.

---

## 5. Business rules that must stay true

- Emails are **globally unique across students and lecturers**.
- User IDs, student numbers, and employee numbers are unique.
- Passwords are stored **only** as SHA-256 hashes (`password_hash`), never plain text.
  Domain objects expose no password getter.
- Courses must be **active** to accept new enrollments or assignments.
- One enrollment per student per course; dropping and re-enrolling reactivates it.
- Students submit only to **PUBLISHED** assignments and only while **actively enrolled**.
- One submission per student per assignment.
- Score must be `0 <= score <= total_marks`; grading happens once.
- Only the creating lecturer may update, delete, publish, close, or grade.
- Assignment lifecycle: `DRAFT → PUBLISHED → CLOSED`; only DRAFT is deletable.
- Publishing creates one `DEADLINE` notification per actively enrolled student.
- Grading creates a `GRADE` notification and marks the submission `GRADED`.

---

## 6. MongoDB specifics

`backend/repositories/database/mongodb.py` is the source of truth for the
production backend.

- Flat documents, related entities linked by ID.
- A shared `MongoStore` owns the client, repository cache, and identity map.
- Hydration guards (`_safe_link`) prevent recursion.
- Each repository hydrates the aggregates its domain methods need
  (assignments on courses, submissions on students/assignments, enrollments and
  notifications on students). Preserve this when adding relationships.
- Assignment IDs use a UUID suffix so restarts cannot overwrite existing records.
- Unique indexes are created best-effort on each collection's public ID.
- MongoDB tests run against a unique throw-away database and drop it afterwards.

When adding a new entity: add its collection mapping, repository class, factory
branch, hydration (`_create`, `_refresh`, `_link`, `_serialize`), indexes, and
integration tests.

---

## 7. Testing standard

The current expectation is **every public endpoint has tests for success and
failure**. Existing suites:

| File | Purpose |
|---|---|
| `tests/api/test_api.py` | Core API integration |
| `tests/api/test_courses_api.py` | Course/enrollment API |
| `tests/api/test_e2e_full.py` | Exhaustive endpoint contract, all error branches |
| `tests/test_mongodb_integration.py` | Atlas persistence/restart basics |
| `tests/test_mongodb_e2e.py` | Full Mongo workflow, aggregates, every repo query |
| `tests/services/*` | Service business rules |
| `tests/test_*.py` | Domain + design patterns + storage backends |

Rules:

- New behavior needs a test; fixed bugs need a regression test.
- API tests must override `get_factory` with an isolated factory.
- Mongo tests must use a unique DB name and drop it in teardown.
- Run the offline suite before finishing; run Mongo tests when persistence changes.
- Do not weaken assertions to make a test pass — fix the implementation.

---

## 8. Git and repository hygiene

- `main` is protected: work on a branch, open a PR, CI must pass, 1 review.
- Never commit `.env`, credentials, `node_modules/`, `dist/`, `__pycache__/`,
  `.pytest_cache/`, `.coverage`, or generated build output.
- `frontend/` is tracked source; `frontend/node_modules` and `frontend/dist` are not.
- Line endings are normalised by `.gitattributes`; formatting by `.editorconfig`.
- Keep the root clean: application code belongs in `backend/` or `frontend/`;
  long-form docs belong in `docs/`.
- Commit messages: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`.

### Before you finish

```powershell
cd backend
python -m pytest -q
cd ..\frontend
npm run build
cd ..
git status --short
```

Confirm there are no accidental secrets, generated files, or unrelated changes.

---

## 9. Known environment notes

- Windows + PowerShell is the documented shell, but commands should stay portable.
- The frontend dev proxy targets `http://localhost:8000`; CORS defaults allow
  `http://localhost:5173` and `http://127.0.0.1:5173`.
- The API uses role IDs in request bodies (no JWT yet). This is intentional.
- `SEED_DEMO=1` runs at import time; demo accounts:
  `demo.lecturer@tracker.local` / `demo123` and
  `demo.student@tracker.local` / `demo123`.
