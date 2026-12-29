"""CORS configuration tests for deployed frontends (GitHub Pages, Vercel)."""

import sys

sys.path.insert(0, ".")

import pytest
from fastapi.testclient import TestClient

from api.dependencies import get_factory
from api.main import app
from repositories.factory import RepositoryFactory


@pytest.fixture
def client():
    factory = RepositoryFactory("MEMORY")
    app.dependency_overrides[get_factory] = lambda: factory
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.mark.parametrize(
    "origin",
    [
        "http://localhost:5173",
        "https://ashwintiwari174.github.io",
        "https://student-assignment-tracker.vercel.app",
        "https://student-assignment-tracker-git-main-ashwintiwari174.vercel.app",
    ],
)
def test_deployed_origins_are_allowed(client, origin):
    response = client.get("/health", headers={"Origin": origin})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin


def test_unknown_origin_is_not_allowed(client):
    response = client.get("/health", headers={"Origin": "https://evil.example.com"})
    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_preflight_allows_deployed_origin(client):
    response = client.options(
        "/api/users/login",
        headers={
            "Origin": "https://student-assignment-tracker.vercel.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert response.status_code == 200
    assert (
        response.headers.get("access-control-allow-origin")
        == "https://student-assignment-tracker.vercel.app"
    )
