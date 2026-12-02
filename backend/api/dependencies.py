"""
api/dependencies.py — FastAPI Dependency Injection
Student Assignment Tracker

Provides a single shared RepositoryFactory instance and service
factories that FastAPI injects into route handlers via Depends().

Storage selection
-----------------
Set ``STORAGE_BACKEND`` to ``MEMORY``, ``FILESYSTEM`` or ``DATABASE``.
When it is not set, ``DATABASE`` is used automatically if ``MONGODB_URI``
is present; otherwise the app falls back to in-memory storage.

Using dependency injection here means:
- Tests can override get_factory() with a fresh in-memory factory
- The storage backend can be switched in one place
- Route handlers never import RepositoryFactory directly
"""

from __future__ import annotations

import os
from functools import lru_cache

# Load a local .env file if python-dotenv is installed. This keeps
# credentials out of source control while still working from the repo root.
try:  # pragma: no cover - optional convenience import
    from dotenv import load_dotenv

    load_dotenv()
except Exception:  # pragma: no cover
    pass

from repositories.factory import RepositoryFactory
from services.user_service import UserService
from services.assignment_service import AssignmentService
from services.submission_service import SubmissionService


def _configured_storage_type() -> str:
    explicit = os.environ.get("STORAGE_BACKEND", "").strip().upper()
    if explicit:
        return explicit
    if os.environ.get("MONGODB_URI", "").strip():
        return "DATABASE"
    return "MEMORY"


@lru_cache(maxsize=1)
def get_factory() -> RepositoryFactory:
    """
    Return the application-wide RepositoryFactory.
    Cached — only one instance is created for the lifetime of the app.
    Override in tests via app.dependency_overrides[get_factory].
    """
    return RepositoryFactory(_configured_storage_type())


def get_user_service(factory: RepositoryFactory = None) -> UserService:
    if factory is None:
        factory = get_factory()
    return UserService(factory)


def get_assignment_service(factory: RepositoryFactory = None) -> AssignmentService:
    if factory is None:
        factory = get_factory()
    return AssignmentService(factory)


def get_submission_service(factory: RepositoryFactory = None) -> SubmissionService:
    if factory is None:
        factory = get_factory()
    return SubmissionService(factory)
