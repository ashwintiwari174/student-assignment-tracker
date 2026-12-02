"""
tests/test_mongodb_e2e.py — full MongoDB end-to-end verification.

Runs only when ``TEST_MONGODB_URI`` is set. Each test uses a throw-away
database that is dropped afterwards, so application data is never touched.

What this suite proves:
- every API workflow persists to real MongoDB,
- data survives a *restart* (a brand-new RepositoryFactory + identity map),
- object aggregates (course ↔ assignment ↔ submission ↔ student) hydrate,
- assignment IDs do not collide after restarts,
- demo seeding is idempotent,
- every MongoDB repository query method behaves correctly.
"""

from __future__ import annotations

import os
import uuid
from contextlib import contextmanager
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from api.dependencies import get_factory
from api.main import app
from repositories.factory import RepositoryFactory

TEST_URI = os.environ.get("TEST_MONGODB_URI")

pytestmark = pytest.mark.skipif(
    not TEST_URI,
    reason="Set TEST_MONGODB_URI to run MongoDB integration tests.",
)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def db_name():
    name = f"sat_e2e_{uuid.uuid4().hex[:10]}"
    yield name
    from pymongo import MongoClient

    client = MongoClient(TEST_URI, serverSelectionTimeoutMS=15000)
    client.drop_database(name)
    client.close()


@pytest.fixture
def factory(db_name):
    return RepositoryFactory(
        "DATABASE", mongodb_uri=TEST_URI, mongodb_db=db_name
    )


@contextmanager
def api(factory):
    """A TestClient wired to a specific RepositoryFactory."""
    app.dependency_overrides[get_factory] = lambda: factory
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()


def _restart(db_name):
    """Simulate a process restart with an empty identity map."""
    return RepositoryFactory(
        "DATABASE", mongodb_uri=TEST_URI, mongodb_db=db_name
    )


# ---------------------------------------------------------------------------
# API helpers
# ---------------------------------------------------------------------------

def _lecturer(client, user_id="l1", email="nkosi@uni.ac.za", employee="EMP001"):
    response = client.post("/api/users/lecturers", json={
        "user_id": user_id, "name": "Dr Nkosi", "email": email,
        "password": "pass123", "department": "Computer Science",
        "employee_number": employee,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _student(client, user_id="s1", email="alice@uni.ac.za", number="219181527"):
    response = client.post("/api/users/students", json={
        "user_id": user_id, "name": "Alice", "email": email,
        "password": "pass123", "student_number": number, "year_of_study": 3,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _course(client, course_id="c1", code="CS301", name="Software Engineering"):
    response = client.post("/api/courses", json={
        "course_id": course_id, "course_name": name,
        "course_code": code, "credit_hours": 15,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _enroll(client, student_id, course_id, enrollment_id):
    response = client.post("/api/enrollments", json={
        "student_id": student_id, "course_id": course_id,
        "enrollment_id": enrollment_id,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _assignment(client, title, course_id="c1", lecturer_id="l1", marks=100,
                due_days=14):
    response = client.post("/api/assignments", json={
        "lecturer_id": lecturer_id, "course_id": course_id, "title": title,
        "description": "A persisted assignment used by the end-to-end suite.",
        "due_date": (date.today() + timedelta(days=due_days)).isoformat(),
        "total_marks": marks,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _publish(client, assignment_id, lecturer_id="l1"):
    response = client.post(
        f"/api/assignments/{assignment_id}/publish",
        json={"lecturer_id": lecturer_id},
    )
    assert response.status_code == 200, response.text
    return response.json()


def _submit(client, assignment_id, student_id="s1", file_url="https://git/alice"):
    response = client.post(
        "/api/submissions",
        params={"assignment_id": assignment_id},
        json={"student_id": student_id, "file_url": file_url},
    )
    assert response.status_code == 201, response.text
    return response.json()


# ---------------------------------------------------------------------------
# The full persisted workflow
# ---------------------------------------------------------------------------

def test_complete_workflow_survives_restart(db_name, factory):
    with api(factory) as client:
        _lecturer(client)
        _lecturer(client, user_id="l2", email="other@uni.ac.za", employee="EMP002")
        _student(client)
        _student(client, user_id="s2", email="bob@uni.ac.za", number="219181528")
        _course(client)
        _course(client, course_id="c2", code="CS302", name="Databases")

        _enroll(client, "s1", "c1", "e1")
        _enroll(client, "s2", "c1", "e2")
        _enroll(client, "s1", "c2", "e3")

        graded = _assignment(client, "Graded Assignment")
        _publish(client, graded["assignment_id"])
        submission = _submit(client, graded["assignment_id"], "s1")
        grade = client.post(
            f"/api/submissions/{submission['submission_id']}/grade",
            json={"lecturer_id": "l1", "score": 88, "feedback": "Great."},
        )
        assert grade.status_code == 201
        assert grade.json()["percentage"] == 88.0

        draft = _assignment(client, "Draft Assignment")
        updated = client.put(
            f"/api/assignments/{draft['assignment_id']}",
            json={"lecturer_id": "l1", "title": "Updated Draft"},
        )
        assert updated.status_code == 200

        late = _assignment(client, "Late Assignment", due_days=1)
        _publish(client, late["assignment_id"])

        # Move the deadline into the past so the next submission is LATE.
        stored = factory.get_assignment_repository().find_by_id(
            late["assignment_id"]
        )
        stored.due_date = date.today() - timedelta(days=1)
        factory.get_assignment_repository().save(stored)
        late_submission = _submit(client, late["assignment_id"], "s2")
        assert late_submission["status"] == "LATE"

        assert client.post("/api/enrollments/e3/drop").status_code == 200
        assert client.post("/api/courses/c2/deactivate").status_code == 200
        profile = client.put("/api/users/students/s1", json={
            "name": "Alice Persisted", "email": "alice.persisted@uni.ac.za",
        })
        assert profile.status_code == 200

    # -------- Restart: a brand-new factory with an empty identity map ----- #
    fresh = _restart(db_name)

    with api(fresh) as client:
        assert client.get("/health").json()["storage"] == "database"

        login = client.post("/api/users/login", json={
            "email": "alice.persisted@uni.ac.za",
            "password": "pass123",
            "role": "STUDENT",
        })
        assert login.status_code == 200, login.text
        assert login.json()["user_id"] == "s1"

        assert len(client.get("/api/users/students").json()) == 2
        assert len(client.get("/api/users/lecturers").json()) == 2

        courses = {c["course_id"]: c for c in client.get("/api/courses").json()}
        assert courses["c1"]["is_active"] is True
        assert courses["c2"]["is_active"] is False

        enrollments = client.get("/api/enrollments/student/s1").json()
        by_id = {e["enrollment_id"]: e for e in enrollments}
        assert by_id["e1"]["status"] == "ACTIVE"
        assert by_id["e3"]["status"] == "DROPPED"

        assignments = {a["title"]: a for a in client.get("/api/assignments").json()}
        assert assignments["Graded Assignment"]["status"] == "PUBLISHED"
        assert assignments["Updated Draft"]["status"] == "DRAFT"
        assert assignments["Late Assignment"]["status"] == "PUBLISHED"

        graded_submissions = client.get(
            f"/api/submissions/assignment/{graded['assignment_id']}"
        ).json()
        assert [s["status"] for s in graded_submissions] == ["GRADED"]
        assert client.get(
            f"/api/submissions/{submission['submission_id']}/grade"
        ).json()["score"] == 88

        student_submissions = client.get("/api/submissions/student/s1").json()
        assert len(student_submissions) == 1

        overdue = {a["title"] for a in client.get("/api/assignments/overdue").json()}
        assert overdue == {"Late Assignment"}

        # Aggregates must hydrate from MongoDB, not from prior process memory.
        student = fresh.get_student_repository().find_by_id("s1")
        assert len(student.get_enrollments()) == 2
        assert len(student._submissions) == 1
        assert len(student.notifications) >= 2  # DEADLINE + GRADE

        lecturer = fresh.get_lecturer_repository().find_by_id("l1")
        assert {a.title for a in lecturer.assignments} == {
            "Graded Assignment", "Updated Draft", "Late Assignment",
        }

        course = fresh.get_course_repository().find_by_id("c1")
        assert {a.title for a in course.get_assignments()} == {
            "Graded Assignment", "Updated Draft", "Late Assignment",
        }
        assert {s.user_id for s in course.get_enrolled_students()} == {"s1", "s2"}

        assignment = fresh.get_assignment_repository().find_by_id(
            graded["assignment_id"]
        )
        assert len(assignment.get_submissions()) == 1
        assert assignment.get_submissions()[0].status == "GRADED"

        # A new assignment after a restart must not overwrite an existing one.
        new_assignment = _assignment(client, "Created After Restart")
        assert new_assignment["assignment_id"] not in {
            graded["assignment_id"], draft["assignment_id"], late["assignment_id"],
        }
        assert len(client.get("/api/assignments").json()) == 4
        assert client.get(
            f"/api/assignments/{graded['assignment_id']}"
        ).status_code == 200

        # Delete a draft and close a published assignment through the API.
        deleted = client.delete(
            f"/api/assignments/{draft['assignment_id']}",
            params={"lecturer_id": "l1"},
        )
        assert deleted.status_code == 200
        assert client.get(
            f"/api/assignments/{draft['assignment_id']}"
        ).status_code == 404

        closed = client.post(
            f"/api/assignments/{graded['assignment_id']}/close",
            json={"lecturer_id": "l1"},
        )
        assert closed.status_code == 200
        assert closed.json()["status"] == "CLOSED"

    # -------- Raw MongoDB assertions -------- #
    from pymongo import MongoClient

    db = MongoClient(TEST_URI)[db_name]
    assert db["students"].count_documents({}) == 2
    assert db["lecturers"].count_documents({}) == 2
    assert db["courses"].count_documents({}) == 2
    assert db["enrollments"].count_documents({}) == 3
    assert db["assignments"].count_documents({}) == 3
    assert db["submissions"].count_documents({}) == 2
    assert db["grades"].count_documents({}) == 1
    assert db["notifications"].count_documents({}) >= 2

    raw_student = db["students"].find_one({"_id": "s1"})
    assert "password" not in raw_student
    assert len(raw_student["password_hash"]) == 64

    raw_assignment = db["assignments"].find_one({"_id": graded["assignment_id"]})
    assert raw_assignment["status"] == "CLOSED"


def test_seed_demo_is_idempotent_in_mongodb(db_name, factory):
    from api.seed_demo import seed_demo

    seed_demo(factory)
    seed_demo(factory)

    from pymongo import MongoClient

    db = MongoClient(TEST_URI)[db_name]
    assert db["lecturers"].count_documents({}) == 1
    assert db["students"].count_documents({}) == 1
    assert db["courses"].count_documents({}) == 2
    assert db["enrollments"].count_documents({}) == 2
    assert db["assignments"].count_documents({}) == 2

    # Demo accounts must still authenticate after a restart.
    fresh = _restart(db_name)
    with api(fresh) as client:
        for email, role in (
            ("demo.lecturer@tracker.local", "LECTURER"),
            ("demo.student@tracker.local", "STUDENT"),
        ):
            response = client.post("/api/users/login", json={
                "email": email, "password": "demo123", "role": role,
            })
            assert response.status_code == 200, response.text


# ---------------------------------------------------------------------------
# Repository-level Mongo coverage
# ---------------------------------------------------------------------------

def test_every_repository_query_and_mutation(factory):
    with api(factory) as client:
        _lecturer(client)
        _student(client)
        _course(client)
        _enroll(client, "s1", "c1", "e1")
        assignment = _assignment(client, "Repo Coverage", marks=50)
        _publish(client, assignment["assignment_id"])
        submission = _submit(client, assignment["assignment_id"])
        client.post(
            f"/api/submissions/{submission['submission_id']}/grade",
            json={"lecturer_id": "l1", "score": 40, "feedback": "OK"},
        )

    students = factory.get_student_repository()
    lecturers = factory.get_lecturer_repository()
    courses = factory.get_course_repository()
    assignments = factory.get_assignment_repository()
    submissions = factory.get_submission_repository()
    grades = factory.get_grade_repository()
    notifications = factory.get_notification_repository()
    enrollments = factory.get_enrollment_repository()

    assert students.count() == 1 and students.exists("s1")
    assert students.find_by_student_number("219181527").user_id == "s1"
    assert [s.user_id for s in students.find_by_course("c1")] == ["s1"]
    assert students.find_by_id("missing") is None
    assert students.find_by_student_number("missing") is None

    assert lecturers.find_by_department("computer science")[0].user_id == "l1"
    assert lecturers.find_by_department("Mathematics") == []
    assert lecturers.find_by_employee_number("EMP001").user_id == "l1"
    assert lecturers.find_by_employee_number("missing") is None

    assert courses.find_by_code("CS301").course_id == "c1"
    assert courses.find_by_code("missing") is None
    assert [c.course_id for c in courses.find_active()] == ["c1"]

    assert [a.title for a in assignments.find_by_course("c1")] == ["Repo Coverage"]
    assert [a.title for a in assignments.find_by_lecturer("l1")] == ["Repo Coverage"]
    assert len(assignments.find_by_status("published")) == 1
    assert assignments.find_by_status("DRAFT") == []
    assert assignments.find_overdue() == []

    assert len(submissions.find_by_student("s1")) == 1
    assert len(submissions.find_by_assignment(assignment["assignment_id"])) == 1
    assert len(submissions.find_by_status("GRADED")) == 1
    found = submissions.find_by_student_and_assignment(
        "s1", assignment["assignment_id"]
    )
    assert found.submission_id == submission["submission_id"]

    grade = grades.find_by_submission(submission["submission_id"])
    assert grade.score == 40
    assert [g.score for g in grades.find_by_student("s1")] == [40]
    assert grades.find_by_student("missing") == []

    assert len(notifications.find_by_student("s1")) >= 2
    assert len(notifications.find_by_trigger_type("deadline")) == 1
    assert len(notifications.find_unread_by_student("s1")) >= 1
    first = notifications.find_by_student("s1")[0]
    first.mark_as_read()
    notifications.save(first)
    assert any(
        n.get_status() == "READ"
        for n in notifications.find_by_student("s1")
    )

    assert enrollments.find_by_student("s1")[0].status == "ACTIVE"
    assert enrollments.find_by_course("c1")[0].student.user_id == "s1"
    assert enrollments.find_by_status("active")[0].enrollment_id == "e1"
    assert enrollments.find_by_student_and_course("s1", "c1") is not None

    # delete / exists / find_all on a disposable draft
    with api(factory) as client:
        disposable = _assignment(client, "Disposable")
    assert assignments.exists(disposable["assignment_id"])
    assignments.delete(disposable["assignment_id"])
    assert not assignments.exists(disposable["assignment_id"])
    with pytest.raises(KeyError):
        assignments.delete(disposable["assignment_id"])
    assert len(assignments.find_all()) == 1
