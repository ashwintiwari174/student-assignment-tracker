"""
tests/api/test_courses_api.py — Course and Enrollment API tests
"""

import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.dependencies import get_factory
from repositories.factory import RepositoryFactory


@pytest.fixture
def client():
    factory = RepositoryFactory("MEMORY")
    app.dependency_overrides[get_factory] = lambda: factory
    with TestClient(app) as test_client:
        yield test_client, factory
    app.dependency_overrides.clear()


@pytest.fixture
def seeded(client):
    c, factory = client
    assert c.post("/api/users/students", json={
        "user_id": "s1", "name": "Alice", "email": "alice@uni.ac.za",
        "password": "pass123", "student_number": "219181527",
        "year_of_study": 3,
    }).status_code == 201
    assert c.post("/api/users/lecturers", json={
        "user_id": "l1", "name": "Dr Nkosi", "email": "nkosi@uni.ac.za",
        "password": "pass123", "department": "Computer Science",
        "employee_number": "EMP001",
    }).status_code == 201
    return c, factory


def test_course_crud(seeded):
    c, _ = seeded
    created = c.post("/api/courses", json={
        "course_id": "c1", "course_name": "Software Engineering",
        "course_code": "CS301", "credit_hours": 15,
    })
    assert created.status_code == 201, created.text
    assert created.json()["is_active"] is True

    listed = c.get("/api/courses")
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert c.get("/api/courses/c1").json()["course_code"] == "CS301"

    duplicate = c.post("/api/courses", json={
        "course_id": "c1", "course_name": "Duplicate",
        "course_code": "CS999", "credit_hours": 10,
    })
    assert duplicate.status_code == 409

    deactivated = c.post("/api/courses/c1/deactivate")
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False
    assert c.get("/api/courses?active_only=true").json() == []


def test_enrollment_lifecycle(seeded):
    c, _ = seeded
    c.post("/api/courses", json={
        "course_id": "c1", "course_name": "Software Engineering",
        "course_code": "CS301", "credit_hours": 15,
    })

    enrolled = c.post("/api/enrollments", json={
        "student_id": "s1", "course_id": "c1", "enrollment_id": "e1",
    })
    assert enrolled.status_code == 201, enrolled.text
    assert enrolled.json()["status"] == "ACTIVE"

    duplicate = c.post("/api/enrollments", json={
        "student_id": "s1", "course_id": "c1",
    })
    assert duplicate.status_code == 409

    assert len(c.get("/api/enrollments/student/s1").json()) == 1
    assert len(c.get("/api/enrollments/course/c1").json()) == 1

    dropped = c.post("/api/enrollments/e1/drop")
    assert dropped.status_code == 200
    assert dropped.json()["status"] == "DROPPED"


def test_api_created_course_and_enrollment_allow_submission(seeded):
    c, _ = seeded
    c.post("/api/courses", json={
        "course_id": "c1", "course_name": "Software Engineering",
        "course_code": "CS301", "credit_hours": 15,
    })
    c.post("/api/enrollments", json={"student_id": "s1", "course_id": "c1"})

    assignment = c.post("/api/assignments", json={
        "lecturer_id": "l1", "course_id": "c1", "title": "API Flow",
        "description": "A complete assignment created through the API.",
        "due_date": "2099-06-01", "total_marks": 100,
    })
    assert assignment.status_code == 201, assignment.text
    assignment_id = assignment.json()["assignment_id"]
    assert c.post(
        f"/api/assignments/{assignment_id}/publish",
        json={"lecturer_id": "l1"},
    ).status_code == 200

    submission = c.post(
        "/api/submissions",
        params={"assignment_id": assignment_id},
        json={"student_id": "s1", "file_url": "https://github.com/alice/work"},
    )
    assert submission.status_code == 201, submission.text
