"""
tests/test_mongodb_integration.py — MongoDB end-to-end tests

These tests only run when ``TEST_MONGODB_URI`` is set, so the normal unit
suite stays fast and offline. They use a throw-away database name and drop it
afterwards, so they never touch application data.

Run locally:

    $env:TEST_MONGODB_URI="mongodb+srv://..."
    python -m pytest tests/test_mongodb_integration.py -v
"""

import os
import uuid

import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.dependencies import get_factory
from repositories.factory import RepositoryFactory

TEST_URI = os.environ.get("TEST_MONGODB_URI")

pytestmark = pytest.mark.skipif(
    not TEST_URI,
    reason="Set TEST_MONGODB_URI to run MongoDB integration tests.",
)


@pytest.fixture
def mongo_client():
    from pymongo import MongoClient

    db_name = f"sat_test_{uuid.uuid4().hex[:10]}"
    client = MongoClient(TEST_URI, serverSelectionTimeoutMS=15000)
    client.admin.command("ping")
    try:
        yield client, db_name
    finally:
        client.drop_database(db_name)
        client.close()


@pytest.fixture
def mongo_factory(mongo_client):
    client, db_name = mongo_client
    return RepositoryFactory("DATABASE", mongodb_uri=TEST_URI, mongodb_db=db_name)


@pytest.fixture
def client(mongo_factory):
    app.dependency_overrides[get_factory] = lambda: mongo_factory
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _seed(client):
    assert client.post("/api/users/lecturers", json={
        "user_id": "l1", "name": "Dr Nkosi", "email": "nkosi@uni.ac.za",
        "password": "pass123", "department": "Computer Science",
        "employee_number": "EMP001",
    }).status_code == 201
    assert client.post("/api/users/students", json={
        "user_id": "s1", "name": "Alice", "email": "alice@uni.ac.za",
        "password": "pass123", "student_number": "219181527",
        "year_of_study": 3,
    }).status_code == 201
    assert client.post("/api/courses", json={
        "course_id": "c1", "course_name": "Software Engineering",
        "course_code": "CS301", "credit_hours": 15,
    }).status_code == 201
    assert client.post("/api/enrollments", json={
        "student_id": "s1", "course_id": "c1", "enrollment_id": "e1",
    }).status_code == 201


def test_password_is_persisted_as_a_hash(client, mongo_client):
    _seed(client)
    _, db_name = mongo_client
    from pymongo import MongoClient

    raw = MongoClient(TEST_URI)[db_name]["students"].find_one({"_id": "s1"})
    assert raw is not None
    assert "password" not in raw
    assert raw["password_hash"] != "pass123"
    assert len(raw["password_hash"]) == 64


def test_full_assignment_lifecycle_is_persisted(client, mongo_factory, mongo_client):
    _seed(client)

    created = client.post("/api/assignments", json={
        "lecturer_id": "l1", "course_id": "c1", "title": "Domain Model",
        "description": "Build the domain model and submit a repository link.",
        "due_date": "2099-06-01", "total_marks": 100,
    })
    assert created.status_code == 201, created.text
    assignment_id = created.json()["assignment_id"]

    published = client.post(
        f"/api/assignments/{assignment_id}/publish", json={"lecturer_id": "l1"}
    )
    assert published.status_code == 200, published.text
    assert published.json()["status"] == "PUBLISHED"

    submitted = client.post(
        "/api/submissions",
        params={"assignment_id": assignment_id},
        json={"student_id": "s1", "file_url": "https://github.com/alice/work"},
    )
    assert submitted.status_code == 201, submitted.text
    submission_id = submitted.json()["submission_id"]

    graded = client.post(
        f"/api/submissions/{submission_id}/grade",
        json={"lecturer_id": "l1", "score": 88, "feedback": "Nice work."},
    )
    assert graded.status_code == 201, graded.text
    assert graded.json()["percentage"] == 88.0

    # A brand-new factory (new identity map) must read the same records from Mongo.
    fresh = RepositoryFactory(
        "DATABASE", mongodb_uri=TEST_URI, mongodb_db=mongo_client[1]
    )
    assert fresh.get_student_repository().find_by_id("s1") is not None
    assert fresh.get_assignment_repository().find_by_id(assignment_id).status == "PUBLISHED"
    assert fresh.get_submission_repository().find_by_id(submission_id).status == "GRADED"
    assert fresh.get_grade_repository().find_by_submission(submission_id).score == 88.0
    assert fresh.get_enrollment_repository().find_by_student_and_course("s1", "c1")


def test_publish_after_restart_still_notifies_enrolled_students(client, mongo_client):
    """Relationships must hydrate from Mongo, not rely on prior in-process state."""
    _seed(client)
    # Create a draft in the first process/factory.
    created = client.post("/api/assignments", json={
        "lecturer_id": "l1", "course_id": "c1", "title": "After Restart",
        "description": "Published by a brand new factory instance.",
        "due_date": "2099-06-01", "total_marks": 40,
    }).json()
    assignment_id = created["assignment_id"]

    # Simulate a restart: brand new factory and no cached objects.
    fresh = RepositoryFactory(
        "DATABASE", mongodb_uri=TEST_URI, mongodb_db=mongo_client[1]
    )
    # Read the course *first* — its enrollments must still be hydrated.
    course = fresh.get_course_repository().find_by_id("c1")
    assert course is not None
    assert [e.student.user_id for e in course._enrollments
            if e.status == "ACTIVE"] == ["s1"]

    from services.assignment_service import AssignmentService

    AssignmentService(fresh).publish_assignment(assignment_id, "l1")

    from pymongo import MongoClient

    db = MongoClient(TEST_URI)[mongo_client[1]]
    notifications = list(db["notifications"].find({
        "trigger_type": "DEADLINE", "student_id": "s1",
    }))
    assert len(notifications) == 1
    assert notifications[0]["status"] == "UNREAD"


def test_all_core_collections_are_written(client, mongo_client):
    _seed(client)
    created = client.post("/api/assignments", json={
        "lecturer_id": "l1", "course_id": "c1", "title": "Persisted",
        "description": "A description long enough for validation.",
        "due_date": "2099-06-01", "total_marks": 50,
    }).json()
    client.post(
        f"/api/assignments/{created['assignment_id']}/publish",
        json={"lecturer_id": "l1"},
    )

    from pymongo import MongoClient

    db = MongoClient(TEST_URI)[mongo_client[1]]
    assert db["students"].count_documents({}) == 1
    assert db["lecturers"].count_documents({}) == 1
    assert db["courses"].count_documents({}) == 1
    assert db["enrollments"].count_documents({}) == 1
    assert db["assignments"].count_documents({}) == 1
    # Publishing creates a DEADLINE notification for the enrolled student.
    assert db["notifications"].count_documents({"trigger_type": "DEADLINE"}) == 1
