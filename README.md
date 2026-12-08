# Student Assignment Tracker

A backend system for managing academic coursework — built in Python, designed around clean architecture principles, and structured for extensibility.

---

## 📌 Overview

The **Student Assignment Tracker** solves a common problem in higher education: students losing track of deadlines across multiple courses, and lecturers lacking a structured platform for distributing and managing coursework.

The system provides:
- A centralised interface for students to view, filter, and monitor assignment deadlines across all enrolled courses
- A management layer for lecturers to create, publish, update, and close assignments
- Automated notifications triggered by deadlines, submissions, and grade releases
- A structured submission and grading pipeline with full status tracking

---

## 🌍 Domain

**Education Technology (EdTech)**

The system occupies the middle ground between overengineered institutional LMS platforms and informal tools like WhatsApp groups — lightweight, role-based, and deadline-focused.

---

## 🎯 Goals

| Goal | Description |
|------|-------------|
| Assignment Management | Lecturers can create, publish, update, and close assignments per course |
| Deadline Visibility | Students see all upcoming deadlines across enrolled courses in one place |
| Submission Tracking | Students can submit work and track submission and grading status |
| Notifications | System generates alerts for deadlines, submission confirmations, and grade releases |
| Role-Based Access | Students and lecturers see and do different things based on their role |

---

## 🛠️ Tech Stack

| Tool | Purpose |
|------|---------|
| Python 3.10+ | Primary implementation language |
| FastAPI | REST API framework with auto OpenAPI docs |
| Uvicorn | ASGI server |
| Pydantic v2 | Request/response validation and serialisation |
| MongoDB (PyMongo) | Persistent document storage via MongoDB Atlas |
| React + Vite | Frontend dashboard (in `frontend/`) |
| pytest | Unit, API and MongoDB integration testing |
| pytest-cov | Coverage reporting |
| httpx | HTTP client for API integration tests |
| Mermaid.js | UML diagrams embedded in Markdown |
| GitHub Projects | Kanban board, sprint planning, issue tracking |

---

## 📁 Project Structure

```text
student-assignment-tracker/
│
├── backend/                      ← Python / FastAPI backend
│   ├── src/                      ← Domain model classes
│   │   ├── user.py
│   │   ├── student.py
│   │   ├── lecturer.py
│   │   ├── course.py
│   │   ├── assignment.py
│   │   ├── submission.py
│   │   ├── grade.py
│   │   ├── notification.py
│   │   └── enrollment.py
│   │
│   ├── creational_patterns/      ← Object creation design patterns
│   ├── repositories/             ← Persistence layer
│   │   └── database/
│   │       └── mongodb.py        ← MongoDB repository implementations
│   ├── services/                 ← Business logic layer
│   ├── api/                      ← REST API layer (FastAPI)
│   │   ├── main.py
│   │   ├── schemas.py
│   │   ├── dependencies.py
│   │   ├── seed_demo.py
│   │   └── routes/
│   ├── tests/                    ← Full backend test suite
│   ├── requirements.txt          ← Backend dependencies
│   ├── .env.example              ← MongoDB / CORS configuration template
│   ├── pytest.ini
│   └── run.ps1                   ← Backend start script
│
├── frontend/                     ← React + Vite dashboard
│   ├── src/
│   ├── package.json
│   └── run.ps1
│
├── docs/                         ← System documentation
├── screenshots/
├── .github/workflows/ci.yml      ← GitHub Actions CI/CD pipeline
│
├── run-backend.ps1               ← Start API from the repo root
├── run-frontend.ps1              ← Start frontend from the repo root
├── AGENTS.md                      ← Guide for contributors and AI agents
├── .gitattributes                 ← Cross-platform line-ending rules
├── .editorconfig                  ← Shared editor formatting
├── README.md
└── ...
```

---

## 🤝 Contributing

Contributions are welcome! This project is open to all skill levels.

### Quick Start for Contributors

1. **Fork** this repository
2. **Pick an issue** labelled `good-first-issue` from the [Issues tab](https://github.com/219181527/student-assignment-tracker/issues)
3. **Clone** your fork and create a feature branch from `dev`
4. **Write code and tests** — all PRs must maintain 80%+ coverage
5. **Submit a PR** with a clear description linking the issue

See [CONTRIBUTING.md](./CONTRIBUTING.md) for full setup instructions, coding standards, and the PR workflow.

### Features Open for Contribution

| Feature | Complexity | Label | Description |
|---------|-----------|-------|-------------|
| Increase test coverage | Low | `good-first-issue` | `lecturer.py` at 64%, `enrollment.py` at 74% |
| Pagination on list endpoints | Medium | `good-first-issue` | Add `?page=` and `?limit=` to all GET list routes |
| JWT Authentication | Medium | `good-first-issue` | Replace role-based ID passing with JWT tokens |
| Email notifications | Medium | `feature-request` | Integrate SendGrid for deadline/grade alerts |
| Notification API | Medium | `feature-request` | Expose unread notifications and mark-as-read endpoints |
| Docker support | Medium | `feature-request` | `Dockerfile` and `docker-compose.yml` |

See [docs/ROADMAP.md](./docs/ROADMAP.md) for the full list of planned features.

---



This project uses **GitHub Actions** for automated testing and releases.

### How It Works

```
Push to any branch
      ↓
CI: Run 321 tests (pytest)
      ↓
  Tests pass? ──No──→ PR blocked from merging
      ↓ Yes
Merge to main approved
      ↓
CD: Build Python wheel
      ↓
GitHub Release created automatically (v1.0.x)
```

### Workflow File

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml)

| Job | Trigger | What it does |
|-----|---------|-------------|
| `Run Tests` | Every push, every PR | Runs 321 tests, uploads results + coverage as artifacts |
| `Build Release Artifact` | Merge to `main` only | Builds Python wheel, creates GitHub Release |

### Running Tests Locally

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Run full test suite
pytest tests/ -v

# With coverage report
pytest tests/ -v --cov=src --cov=creational_patterns --cov=repositories --cov=services --cov=api --cov-report=term-missing
```

### Branch Protection

The `main` branch is protected:
- All changes must go through a pull request
- CI must pass before merging is allowed
- At least 1 review required
- See [`docs/PROTECTION.md`](./docs/PROTECTION.md) for full details

---



### Prerequisites

- Python 3.10+
- pip
- Node.js 18+ (for the frontend)

### Installation

```bash
git clone https://github.com/219181527/student-assignment-tracker.git
cd student-assignment-tracker/backend
pip install -r requirements.txt
```

### Configure MongoDB

Copy `backend/.env.example` to `backend/.env` and fill in your connection string:

```env
STORAGE_BACKEND=DATABASE
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=student_assignment_tracker
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

`.env` is git-ignored. If `MONGODB_URI` is set, the API uses MongoDB
automatically; otherwise it falls back to in-memory storage.

### Cloud deployment: GitHub Pages, Render, and MongoDB Atlas

The GitHub Pages site hosts the React frontend only. The FastAPI service and
MongoDB database run separately: Render hosts the API, and MongoDB Atlas stores
the application data. The repository's `render.yaml` configures the API service
and its environment variables.

1. Create an Atlas cluster and a database user. In Atlas Network Access, allow
   the outbound IP addresses shown for the Render service. Avoid `0.0.0.0/0`
   unless you deliberately accept the wider exposure.
2. In Render, create a new Blueprint from this repository and deploy
   `render.yaml`. Enter the Atlas connection string when prompted for
   `MONGODB_URI`; do not commit it to the repository. The service name in the
   Blueprint provides the default API URL used by the Pages build.
3. In the GitHub repository settings, set Pages' publishing source to
   **GitHub Actions**. The workflow at `.github/workflows/pages.yml` builds the
   frontend with the correct project-site path and deploys it on pushes to
   `main`.
4. The frontend's API origin lives in `frontend/.env.production` and is also the
   workflow's fallback (`https://student-assignment-tracker-gjet.onrender.com`).
   If Render assigns a different service URL, either edit that file or add a
   repository Actions variable named `VITE_API_BASE_URL` with the origin (for
   example, `https://your-service.onrender.com`). The workflow also accepts a
   variable named `API_BASE_URL`, and the Vite config maps either name to the
   value the app reads. Use the origin only; do not append `/api`, because the
   client paths already include it. The workflow variable takes precedence over
   the committed value.
5. After deployment, check the API's `/health` endpoint and `/docs`, then test
   a frontend flow that reads or writes data. The health endpoint reports the
   selected storage backend; it does not verify Atlas credentials or network
   access. Render's free web services may take longer to respond after idle
   periods.

### Run the API

```bash
cd backend
uvicorn api.main:app --reload
```

Or from the repository root (Windows PowerShell):

```powershell
.\run-backend.ps1
```

Optional one-step demo data (works with MongoDB):

```powershell
.\run-backend.ps1 -SeedDemo
```

| URL | Description |
|-----|-------------|
| `http://localhost:8000/` | Redirects to the interactive API docs |
| `http://localhost:8000/docs` | Swagger UI — interactive API explorer |
| `http://localhost:8000/redoc` | ReDoc — clean reference documentation |
| `http://localhost:8000/health` | Health check |
| `http://localhost:8000/openapi.json` | Raw OpenAPI spec |

### Run Tests

```bash
cd backend

# Full test suite
pytest tests/ -v

# With coverage report
pytest tests/ -v --cov=src --cov=creational_patterns --cov=repositories --cov=services --cov=api --cov-report=term-missing
```

### Verify CRUD Operations

```bash
cd backend
python -c "
from repositories.factory import RepositoryFactory
from src.student import Student

factory = RepositoryFactory('MEMORY')
repo = factory.get_student_repository()

s = Student('s1', 'Alice', 'alice@uni.ac.za', 'pass', 'STU001', 2)
s.register()
repo.save(s)

print(repo.find_by_id('s1'))        # Student object
print(repo.exists('s1'))            # True
print(repo.count())                 # 1

s.update_profile(name='Alice Updated')
repo.save(s)
print(repo.find_by_id('s1').name)   # Alice Updated

repo.delete('s1')
print(repo.find_by_id('s1'))        # None
"
```

---

## 🏗️ Architecture

### Domain Layer (`/backend/src`)

Nine domain classes with private attributes, typed method signatures, and enforced business rules:

| Class | Responsibility |
|-------|---------------|
| `User` | Base class — authentication, registration, profile management |
| `Student` | Deadline tracking, assignment submission, enrollment access |
| `Lecturer` | Assignment lifecycle management with ownership enforcement |
| `Course` | Owns assignments (composition), tracks enrollments (aggregation) |
| `Assignment` | `DRAFT → PUBLISHED → CLOSED` lifecycle, triggers notifications on publish |
| `Submission` | Late detection at construction time, triggers grade notifications |
| `Grade` | Score storage, percentage computation against total marks |
| `Notification` | Typed alerts (`DEADLINE`, `SUBMISSION`, `GRADE`) with traceable source |
| `Enrollment` | Resolves the `Student ↔ Course` many-to-many relationship |

---

### Creational Patterns (`/backend/creational_patterns`)

Six design patterns applied to real domain problems:

| Pattern | Applied To | Why |
|---------|-----------|-----|
| Simple Factory | `UserFactory` | Registration sends a role string — one factory creates `Student` or `Lecturer` without exposing subclass imports |
| Factory Method | `NotificationCreator` | Each trigger type builds differently-worded notifications — subclasses own their construction logic independently |
| Abstract Factory | `DashboardFactory` | Students and lecturers see incompatible views of the same data — factory guarantees compatible component families per role |
| Builder | `AssignmentBuilder` + `AssignmentDirector` | Assignments have 9+ configurable fields — builder prevents half-built objects; Director provides named templates (quiz, essay, project) |
| Prototype | `AssignmentTemplateRegistry` | Recurring assignments cloned from registered templates — mutations on clones never affect the stored original |
| Singleton | `NotificationService` | One global dispatcher prevents duplicate alerts — double-checked locking for thread safety |

---

### Service Layer (`/backend/services`)

Business logic encapsulated in service classes, each injected with a `RepositoryFactory`:

| Service | Responsibility |
|---------|---------------|
| `UserService` | Registration (duplicate prevention), login, profile updates |
| `AssignmentService` | Full `DRAFT → PUBLISHED → CLOSED` lifecycle with ownership enforcement |
| `SubmissionService` | Enrollment validation, one-submission rule, score range checks, grading |
| `CourseService` | Course catalogue creation, lookup, and deactivation |
| `EnrollmentService` | Student ↔ course enrollment, duplicate prevention, dropping |

All services share a typed exception hierarchy that maps directly to HTTP status codes:

| Exception | HTTP | Meaning |
|-----------|------|---------|
| `NotFoundError` | 404 | Entity does not exist |
| `ConflictError` | 409 | Business rule violation |
| `PermissionError` | 403 | Unauthorised action |
| `ValidationError` | 422 | Invalid input data |

---

### REST API (`/backend/api`)

Built with **FastAPI**. Auto-documented via Swagger UI at `/docs`.

**Five routers:**

| Router | Prefix | Endpoints |
|--------|--------|-----------|
| Users | `/api/users` | Register, login, get, list, update students and lecturers |
| Assignments | `/api/assignments` | Create, publish, close, delete, update, list, overdue |
| Submissions | `/api/submissions` | Submit, grade, get, list by assignment/student |
| Courses | `/api/courses` | Create, get, list, deactivate courses |
| Enrollments | `/api/enrollments` | Enroll, drop, list by student/course |

See [`docs/api/API_DOCS.md`](./docs/api/API_DOCS.md) for the full endpoint reference.

---

### Persistence Layer (`/backend/repositories`)

A repository pattern implementation with swappable storage backends:

```
Repository[T, ID]              ← Generic interface (6 CRUD operations)
    └── StudentRepository      ← Entity interface (+ domain-specific finders)
            ├── InMemoryStudentRepository     ← dict / HashMap
            ├── FileSystemStudentRepository   ← JSON files
            └── DatabaseStudentRepository     ← SQL/NoSQL (pluggable)
```

**Generic interfaces** — `save`, `find_by_id`, `find_all`, `delete`, `exists`, `count` defined once in `base.py`, inherited by all nine entity repositories. Domain-specific finders (`find_by_course`, `find_overdue`, `find_by_student_and_assignment`) declared per entity interface.

**In-memory** — Python `dict` backing store. O(1) CRUD, zero setup. Default for testing and local development.

**Filesystem** — JSON file backing store. Data persists across restarts. Fully implemented for `Student`, `Course`, `Lecturer`, and `Notification`.

**Database (MongoDB)** — Fully implemented in `backend/repositories/database/mongodb.py`.
Every entity lives in its own collection (`students`, `lecturers`, `courses`,
`assignments`, `submissions`, `grades`, `notifications`, `enrollments`).
Related records are linked by ID and re-hydrated into domain objects on read,
so the service and API layers are storage-agnostic. Passwords are stored only
as SHA-256 hashes. Configure via `MONGODB_URI` / `MONGODB_DB`.

#### Storage Abstraction — `RepositoryFactory`

Switching backends is a single line:

```python
factory = RepositoryFactory("MEMORY")      # default — no setup required
factory = RepositoryFactory("FILESYSTEM")  # persistent JSON storage
factory = RepositoryFactory("DATABASE")    # production database
```

The Factory Pattern was chosen over Dependency Injection because the storage backend is an application-wide decision made at startup — not a per-service concern. All repositories share the same backend, making a factory simpler and equally flexible.

| Consideration | Factory ✅ | Dependency Injection |
|---------------|-----------|---------------------|
| Backend decision scope | Application-wide | Per-component |
| Configuration | Single string | DI container required |
| Complexity | Low | Higher |
| Best for | One backend for all services | Different backends per service |

---

## 🧪 Testing

```
321 offline unit/API tests + 7 MongoDB integration tests | 74%+ coverage
```

MongoDB integration tests run only when `TEST_MONGODB_URI` is set; they use a
throw-away database and drop it afterwards:

```powershell
cd backend
$env:TEST_MONGODB_URI = "mongodb+srv://..."
python -m pytest tests/test_mongodb_integration.py tests/test_mongodb_e2e.py -v
```

| Module | Tests | What's covered |
|--------|-------|---------------|
| `test_simple_factory.py` | 13 | Role creation, case-insensitivity, password hashing |
| `test_factory_method.py` | 16 | All three notification creators |
| `test_abstract_factory.py` | 19 | Component families, role compatibility |
| `test_builder.py` | 22 | Attribute setting, chaining, Director templates |
| `test_prototype.py` | 15 | Clone independence, registry isolation |
| `test_singleton.py` | 16 | Identity, thread safety (20 threads) |
| `test_repository_factory.py` | 34 | Backend routing, caching, isolation |
| `test_storage_backends.py` | 39 | FileSystem CRUD, JSON persistence |
| `test_mongodb_integration.py` | 4 | Atlas persistence, password hashing, restart hydration |
| `tests/services/test_user_service.py` | 21 | Registration, login, profile management |
| `tests/services/test_assignment_service.py` | 22 | Assignment lifecycle, ownership rules |
| `tests/services/test_submission_service.py` | 30 | Submission, grading, score validation |
| `tests/api/test_api.py` | 30 | End-to-end API integration tests |
| `tests/api/test_courses_api.py` | 3 | Course and enrollment API flow |
| `tests/api/test_e2e_full.py` | 26 | Every endpoint, happy path + all error branches |
| `tests/test_mongodb_e2e.py` | 3 | Full Mongo workflow, restart hydration, repo queries |

---

## 📊 Project Management

Development tracked using GitHub's native tooling:

- **Issues** — features, bugs, and enhancements with labels (`feature`, `bug`, `enhancement`)
- **Kanban Board** — custom columns: `Backlog`, `Ready`, `In Progress`, `Testing`, `Blocked`, `Done`
- **Milestones** — sprint goals with due dates
- **CHANGELOG.md** — all notable changes documented per release

![Kanban Board](screenshots/kanban_board.png)

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [System Specification](./docs/SPECIFICATION.md) | Functional and non-functional requirements |
| [System Architecture](./docs/ARCHITECTURE.md) | High-level architecture decisions |
| [Stakeholder Analysis](./docs/STAKEHOLDERS.md) | Roles, interests, and influence |
| [Requirements](./docs/REQUIREMENTS.md) | FR1–FR9 with acceptance criteria |
| [Use Cases](./docs/USE_CASES.md) | UC1–UC9 with specifications |
| [Domain Model](./docs/DOMAIN_MODEL.md) | Entities, relationships, business rules |
| [Class Diagram](./docs/CLASS_DIAGRAM.md) | Full UML with method signatures |
| [Repository Class Diagram](./backend/repositories/REPOSITORY_CLASS_DIAGRAM.md) | Repository layer UML |
| [State Diagrams](./docs/state_diagrams/) | Lifecycle diagrams for all 8 entities |
| [Activity Diagrams](./docs/activity_diagrams/) | Flow diagrams for all 8 use cases |

---

## 🐛 Known Issues

| Issue | Description |
|-------|-------------|
| [#17](../../issues/17) | Increase test coverage on `lecturer.py` (64%) and `enrollment.py` (74%) to 90%+ |

---

## 👤 Author

**Mongameli Shasha**
GitHub: [github.com/219181527](https://github.com/219181527)