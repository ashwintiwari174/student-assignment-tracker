"""Health endpoint tests for storage readiness reporting."""

import sys

sys.path.insert(0, ".")

import pytest
from fastapi.testclient import TestClient

from api.dependencies import get_factory
from api.main import app


class _FakeFactory:
    def __init__(self, storage_type, ready):
        self.storage_type = storage_type
        self._ready = ready

    def ping(self):
        return self._ready


@pytest.fixture
def make_client():
    def _make(factory):
        app.dependency_overrides[get_factory] = lambda: factory
        return TestClient(app)

    yield _make
    app.dependency_overrides.clear()


def test_database_connected_returns_200(make_client):
    client = make_client(_FakeFactory("DATABASE", True))
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["database"] == "connected"


def test_database_unreachable_returns_503(make_client):
    client = make_client(_FakeFactory("DATABASE", False))
    response = client.get("/health")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["database"] == "unreachable"


def test_memory_backend_keeps_original_payload(make_client):
    client = make_client(_FakeFactory("MEMORY", True))
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "Student Assignment Tracker API",
        "storage": "memory",
    }
