"""
api/main.py — FastAPI Application Entry Point
Student Assignment Tracker

Starts the FastAPI application, registers all routers, configures
OpenAPI metadata, and sets up global exception handlers.

Run locally:
    uvicorn api.main:app --reload

Swagger UI:    http://localhost:8000/docs
ReDoc:         http://localhost:8000/redoc
OpenAPI JSON:  http://localhost:8000/openapi.json
"""

import os

from fastapi import FastAPI, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from api.routes import (
    users, assignments, submissions, courses, enrollments,
)
from api.dependencies import get_factory
from repositories.factory import RepositoryFactory
from services.base import (
    ServiceError, NotFoundError, ValidationError,
    ConflictError, PermissionError,
)

# ---------------------------------------------------------------------------
# Application instance
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Student Assignment Tracker API",
    description="""
A RESTful API for managing academic assignments, submissions, and grading.

## Features
- **User Management** — Register students and lecturers, authenticate, update profiles
- **Assignment Lifecycle** — Create, publish, close, and delete assignments
- **Submission & Grading** — Submit work, enforce enrollment rules, grade submissions

## Architecture
```
Client → API Layer → Service Layer → Repository Layer → Storage
```

## Authentication
This API uses role-based access. Pass `lecturer_id` or `student_id` in
request bodies to identify the acting user. Full JWT authentication is
planned for a future release.
    """,
    version="1.0.0",
    contact={
        "name": "Mongameli Shasha",
        "url": "https://github.com/219181527/student-assignment-tracker",
    },
    license_info={
        "name": "MIT",
    },
    openapi_tags=[
        {
            "name": "Users",
            "description": "Student and lecturer registration, login, and profile management.",
        },
        {
            "name": "Assignments",
            "description": "Create, update, publish, close, and delete assignments.",
        },
        {
            "name": "Submissions",
            "description": "Submit assignments and manage grading.",
        },
        {
            "name": "Courses",
            "description": "Create and browse the course catalogue.",
        },
        {
            "name": "Enrollments",
            "description": "Enroll students in courses and manage active enrollments.",
        },
    ],
)

# ---------------------------------------------------------------------------
# CORS — allows the Vite dev server (and deployed frontends) to call the API
# ---------------------------------------------------------------------------

_DEFAULT_CORS_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://ashwintiwari174.github.io",
)

# Always keep the built-in origins (dev server + GitHub Pages) so a deployment
# that only sets CORS_ORIGINS to localhost does not lock out the hosted app.
_cors_origins = list(_DEFAULT_CORS_ORIGINS)
for _origin in os.environ.get("CORS_ORIGINS", "").split(","):
    _origin = _origin.strip()
    if _origin and _origin not in _cors_origins:
        _cors_origins.append(_origin)

# Every Vercel project and preview deployment gets a *.vercel.app origin.
# Credentials are not used (login IDs are sent in the request body), so
# allowing this pattern is safe and keeps preview deployments working.
_VERCEL_ORIGIN_REGEX = r"https://[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.vercel\.app"

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins or ["*"],
    allow_origin_regex=_VERCEL_ORIGIN_REGEX,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Global exception handlers — map service errors to HTTP responses
# ---------------------------------------------------------------------------

@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError):
    return JSONResponse(
        status_code=404,
        content={"error": "NotFoundError", "detail": exc.message},
    )


@app.exception_handler(ValidationError)
async def validation_handler(request: Request, exc: ValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": "ValidationError", "detail": exc.message},
    )


@app.exception_handler(ConflictError)
async def conflict_handler(request: Request, exc: ConflictError):
    return JSONResponse(
        status_code=409,
        content={"error": "ConflictError", "detail": exc.message},
    )


@app.exception_handler(PermissionError)
async def permission_handler(request: Request, exc: PermissionError):
    return JSONResponse(
        status_code=403,
        content={"error": "PermissionError", "detail": exc.message},
    )


@app.exception_handler(ServiceError)
async def service_error_handler(request: Request, exc: ServiceError):
    return JSONResponse(
        status_code=500,
        content={"error": "ServiceError", "detail": exc.message},
    )

# ---------------------------------------------------------------------------
# Register routers
# ---------------------------------------------------------------------------

app.include_router(users.router)
app.include_router(assignments.router)
app.include_router(submissions.router)
app.include_router(courses.router)
app.include_router(enrollments.router)


# ---------------------------------------------------------------------------
# Development-only demo seeding (opt-in via SEED_DEMO=1)
# ---------------------------------------------------------------------------

if os.environ.get("SEED_DEMO") == "1":
    from api.dependencies import get_factory
    from api.seed_demo import seed_demo

    seed_demo(get_factory())


# ---------------------------------------------------------------------------
# API landing page
# ---------------------------------------------------------------------------

@app.get("/", include_in_schema=False)
def root():
    """Send browser visits to the interactive API documentation."""
    return RedirectResponse(url="/docs")


# ---------------------------------------------------------------------------
# Custom ReDoc (fixes blank page caused by CDN issues)
# ---------------------------------------------------------------------------

from fastapi.responses import HTMLResponse

@app.get("/redoc", include_in_schema=False)
def redoc():
    return HTMLResponse("""
<!DOCTYPE html>
<html>
  <head>
    <title>Student Assignment Tracker API - ReDoc</title>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700" rel="stylesheet">
    <style>body { margin: 0; padding: 0; }</style>
  </head>
  <body>
    <redoc spec-url='/openapi.json'></redoc>
    <script src="https://cdn.jsdelivr.net/npm/redoc@latest/bundles/redoc.standalone.js"></script>
  </body>
</html>
    """)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["Health"], summary="Health check")
def health(factory: RepositoryFactory = Depends(get_factory)):
    """Return API and storage health.

    For the database backend this performs a real MongoDB ping, so a broken
    connection reports 503 instead of a misleading 200.
    """
    storage = factory.storage_type.lower()
    ready = factory.ping()
    if storage != "database":
        return {
            "status": "ok",
            "service": "Student Assignment Tracker API",
            "storage": storage,
        }

    payload = {
        "status": "ok" if ready else "degraded",
        "service": "Student Assignment Tracker API",
        "storage": storage,
        "database": "connected" if ready else "unreachable",
    }
    if not ready:
        return JSONResponse(status_code=503, content=payload)
    return payload


# ---------------------------------------------------------------------------
# Database errors — surface a clear 503 instead of an opaque 500
# ---------------------------------------------------------------------------

try:  # pragma: no cover - pymongo is a runtime dependency in production
    from pymongo.errors import PyMongoError
except Exception:  # pragma: no cover
    PyMongoError = None

if PyMongoError is not None:
    @app.exception_handler(PyMongoError)
    async def database_error_handler(request: Request, exc: Exception):
        return JSONResponse(
            status_code=503,
            content={
                "error": "DatabaseUnavailable",
                "detail": "The database is currently unreachable. Please try again shortly.",
            },
        )