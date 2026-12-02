"""
tests/api/test_e2e_full.py — exhaustive end-to-end API contract tests.

Every public endpoint is exercised through FastAPI → Service → Repository.
The suite intentionally covers both happy paths and *every documented error
branch* (400/403/404/409/422), because those are the places where a working
demo can quietly break in production.

Uses an isolated in-memory factory so it runs offline and fast. The matching
MongoDB suite lives in ``tests/test_mongodb_e2e.py``.
"""

from __future__ import annotations

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from api.dependencies import get_factory
from api.main import app
from repositories.factory import RepositoryFactory


# ---------------------------------------------------------------------------
# Fixtures and helpers
# ---------------------------------------------------------------------------

@pytest.fixture
def ctx():
    factory = RepositoryFactory("MEMORY")
    app.dependency_overrides[get_factory] = lambda: factory
    with TestClient(app) as client:
        yield client, factory
    app.dependency_overrides.clear()


def _lecturer(client, user_id="l1", email="nkosi@uni.ac.za", employee="EMP001"):
    response = client.post("/api/users/lecturers", json={
        "user_id": user_id,
        "name": "Dr Nkosi",
        "email": email,
        "password": "pass123",
        "department": "Computer Science",
        "employee_number": employee,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _student(client, user_id="s1", email="alice@uni.ac.za", number="219181527"):
    response = client.post("/api/users/students", json={
        "user_id": user_id,
        "name": "Alice Dlamini",
        "email": email,
        "password": "pass123",
        "student_number": number,
        "year_of_study": 3,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _course(client, course_id="c1", code="CS301", name="Software Engineering"):
    response = client.post("/api/courses", json={
        "course_id": course_id,
        "course_name": name,
        "course_code": code,
        "credit_hours": 15,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _enroll(client, student_id="s1", course_id="c1", enrollment_id=None):
    payload = {"student_id": student_id, "course_id": course_id}
    if enrollment_id:
        payload["enrollment_id"] = enrollment_id
    response = client.post("/api/enrollments", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _assignment(
    client,
    lecturer_id="l1",
    course_id="c1",
    title="Domain Model",
    due: str | None = None,
    marks=100,
):
    response = client.post("/api/assignments", json={
        "lecturer_id": lecturer_id,
        "course_id": course_id,
        "title": title,
        "description": "Build the domain model and submit a repository link.",
        "due_date": due or (date.today() + timedelta(days=14)).isoformat(),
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


@pytest.fixture
def seeded(ctx):
    """A complete, valid course with one lecturer, one student and enrollment."""
    client, factory = ctx
    _lecturer(client)
    _student(client)
    _course(client)
    _enroll(client)
    return client, factory


# ---------------------------------------------------------------------------
# Platform endpoints
# ---------------------------------------------------------------------------

class TestPlatform:
    def test_health_reports_storage_backend(self, ctx):
        client, _ = ctx
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {
            "status": "ok",
            "service": "Student Assignment Tracker API",
            "storage": "memory",
        }

    def test_root_redirects_to_docs(self, ctx):
        client, _ = ctx
        response = client.get("/", follow_redirects=False)
        assert response.status_code in (307, 308)
        assert response.headers["location"] == "/docs"

    def test_swagger_and_redoc_render(self, ctx):
        client, _ = ctx
        assert client.get("/docs").status_code == 200
        assert client.get("/redoc").status_code == 200

    def test_openapi_lists_every_router(self, ctx):
        client, _ = ctx
        paths = client.get("/openapi.json").json()["paths"]
        for prefix in ("/api/users", "/api/courses", "/api/enrollments",
                       "/api/assignments", "/api/submissions"):
            assert any(path.startswith(prefix) for path in paths), prefix

    def test_cors_allows_the_vite_dev_origin(self, ctx):
        client, _ = ctx
        response = client.get("/health", headers={"Origin": "http://localhost:5173"})
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


# ---------------------------------------------------------------------------
# Users and authentication
# ---------------------------------------------------------------------------

class TestUsers:
    def test_registration_and_lookup(self, ctx):
        client, _ = ctx
        lecturer = _lecturer(client)
        student = _student(client)

        assert lecturer["role"] == "LECTURER" and lecturer["is_active"] is True
        assert "password" not in lecturer and "password_hash" not in lecturer
        assert student["role"] == "STUDENT" and student["is_active"] is True

        assert client.get("/api/users/students").json()[0]["user_id"] == "s1"
        assert client.get("/api/users/lecturers").json()[0]["user_id"] == "l1"
        assert client.get("/api/users/students/s1").status_code == 200
        assert client.get("/api/users/lecturers/l1").status_code == 200
        assert client.get("/api/users/students/nope").status_code == 404
        assert client.get("/api/users/lecturers/nope").status_code == 404

    def test_duplicate_email_is_rejected_across_both_roles(self, ctx):
        client, _ = ctx
        _student(client, email="shared@uni.ac.za", number="S-1")

        duplicate_student = client.post("/api/users/students", json={
            "user_id": "s2", "name": "Bob", "email": "shared@uni.ac.za",
            "password": "pass123", "student_number": "S-2", "year_of_study": 2,
        })
        assert duplicate_student.status_code == 409

        duplicate_lecturer = client.post("/api/users/lecturers", json={
            "user_id": "l1", "name": "Dr Bob", "email": "shared@uni.ac.za",
            "password": "pass123", "department": "CS", "employee_number": "E-1",
        })
        assert duplicate_lecturer.status_code == 409

    def test_duplicate_ids_numbers_and_employee_numbers(self, ctx):
        client, _ = ctx
        _student(client, user_id="s1", email="a@uni.ac.za", number="S-1")
        _lecturer(client, user_id="l1", email="b@uni.ac.za", employee="E-1")

        same_id = client.post("/api/users/students", json={
            "user_id": "s1", "name": "Other", "email": "other@uni.ac.za",
            "password": "pass123", "student_number": "S-9", "year_of_study": 1,
        })
        assert same_id.status_code == 409

        same_number = client.post("/api/users/students", json={
            "user_id": "s2", "name": "Other", "email": "other@uni.ac.za",
            "password": "pass123", "student_number": "S-1", "year_of_study": 1,
        })
        assert same_number.status_code == 409

        same_employee = client.post("/api/users/lecturers", json={
            "user_id": "l2", "name": "Other", "email": "other2@uni.ac.za",
            "password": "pass123", "department": "CS", "employee_number": "E-1",
        })
        assert same_employee.status_code == 409

    def test_registration_validates_payload(self, ctx):
        client, _ = ctx
        short_password = client.post("/api/users/students", json={
            "user_id": "s1", "name": "Alice", "email": "a@uni.ac.za",
            "password": "123", "student_number": "S-1", "year_of_study": 3,
        })
        assert short_password.status_code == 422

        bad_year = client.post("/api/users/students", json={
            "user_id": "s1", "name": "Alice", "email": "a@uni.ac.za",
            "password": "pass123", "student_number": "S-1", "year_of_study": 0,
        })
        assert bad_year.status_code == 422

    def test_login_success_and_failures(self, ctx):
        client, _ = ctx
        _student(client)
        _lecturer(client)

        ok = client.post("/api/users/login", json={
            "email": "alice@uni.ac.za", "password": "pass123", "role": "STUDENT",
        })
        assert ok.status_code == 200
        assert ok.json()["user_id"] == "s1"

        wrong_password = client.post("/api/users/login", json={
            "email": "alice@uni.ac.za", "password": "wrong", "role": "STUDENT",
        })
        assert wrong_password.status_code == 422

        wrong_role = client.post("/api/users/login", json={
            "email": "alice@uni.ac.za", "password": "pass123", "role": "LECTURER",
        })
        assert wrong_role.status_code == 404

        invalid_role = client.post("/api/users/login", json={
            "email": "alice@uni.ac.za", "password": "pass123", "role": "ADMIN",
        })
        assert invalid_role.status_code == 422

        unknown = client.post("/api/users/login", json={
            "email": "ghost@uni.ac.za", "password": "pass123", "role": "STUDENT",
        })
        assert unknown.status_code == 404

    def test_profile_updates_and_email_conflicts(self, ctx):
        client, _ = ctx
        _student(client, user_id="s1", email="a@uni.ac.za", number="S-1")
        _student(client, user_id="s2", email="b@uni.ac.za", number="S-2")

        updated = client.put("/api/users/students/s1", json={
            "name": "Alice Updated", "email": "new@uni.ac.za",
        })
        assert updated.status_code == 200
        assert updated.json()["name"] == "Alice Updated"
        assert updated.json()["email"] == "new@uni.ac.za"

        conflict = client.put("/api/users/students/s1", json={"email": "b@uni.ac.za"})
        assert conflict.status_code == 409

        missing = client.put("/api/users/students/nope", json={"name": "Nobody"})
        assert missing.status_code == 404

        _lecturer(client, user_id="l1", email="l@uni.ac.za", employee="E-1")
        _lecturer(client, user_id="l2", email="l2@uni.ac.za", employee="E-2")
        lecturer_update = client.put("/api/users/lecturers/l1", json={
            "name": "Dr Updated", "email": "l1-new@uni.ac.za",
        })
        assert lecturer_update.status_code == 200
        assert lecturer_update.json()["name"] == "Dr Updated"

        lecturer_conflict = client.put(
            "/api/users/lecturers/l1", json={"email": "l2@uni.ac.za"}
        )
        assert lecturer_conflict.status_code == 409

        missing_lecturer = client.put("/api/users/lecturers/nope", json={"name": "X"})
        assert missing_lecturer.status_code == 404

    def test_service_validation_errors_map_to_422(self, ctx):
        client, _ = ctx
        empty_name = client.post("/api/users/students", json={
            "user_id": "s1", "name": "", "email": "a@uni.ac.za",
            "password": "pass123", "student_number": "S-1", "year_of_study": 3,
        })
        assert empty_name.status_code == 422

        empty_department = client.post("/api/users/lecturers", json={
            "user_id": "l1", "name": "Dr X", "email": "l@uni.ac.za",
            "password": "pass123", "department": "", "employee_number": "E-1",
        })
        assert empty_department.status_code == 422

    def test_inactive_account_cannot_log_in(self, ctx):
        client, factory = ctx
        _student(client)
        student = factory.get_student_repository().find_by_id("s1")
        student._is_active = False
        factory.get_student_repository().save(student)

        response = client.post("/api/users/login", json={
            "email": "alice@uni.ac.za", "password": "pass123", "role": "STUDENT",
        })
        assert response.status_code == 422


# ---------------------------------------------------------------------------
# Courses and enrollments
# ---------------------------------------------------------------------------

class TestCoursesAndEnrollments:
    def test_course_crud_and_validation(self, ctx):
        client, _ = ctx
        created = _course(client)
        assert created["is_active"] is True

        assert client.get("/api/courses").json()[0]["course_id"] == "c1"
        assert client.get("/api/courses/c1").status_code == 200
        assert client.get("/api/courses/nope").status_code == 404

        duplicate_id = client.post("/api/courses", json={
            "course_id": "c1", "course_name": "Other", "course_code": "CS999",
        })
        assert duplicate_id.status_code == 409

        duplicate_code = client.post("/api/courses", json={
            "course_id": "c2", "course_name": "Other", "course_code": "CS301",
        })
        assert duplicate_code.status_code == 409

        invalid_credits = client.post("/api/courses", json={
            "course_id": "c2", "course_name": "Other", "course_code": "CS999",
            "credit_hours": 0,
        })
        assert invalid_credits.status_code == 422

        deactivated = client.post("/api/courses/c1/deactivate")
        assert deactivated.status_code == 200
        assert deactivated.json()["is_active"] is False
        assert client.get("/api/courses?active_only=true").json() == []
        assert client.get("/api/courses?active_only=false").json()[0]["is_active"] is False
        assert client.post("/api/courses/nope/deactivate").status_code == 404

    def test_enrollment_lifecycle_and_errors(self, ctx):
        client, _ = ctx
        _student(client)
        _course(client)

        missing_student = client.post("/api/enrollments", json={
            "student_id": "nope", "course_id": "c1",
        })
        assert missing_student.status_code == 404

        missing_course = client.post("/api/enrollments", json={
            "student_id": "s1", "course_id": "nope",
        })
        assert missing_course.status_code == 404

        enrollment = _enroll(client, enrollment_id="e1")
        assert enrollment["status"] == "ACTIVE"

        duplicate = client.post("/api/enrollments", json={
            "student_id": "s1", "course_id": "c1",
        })
        assert duplicate.status_code == 409

        assert len(client.get("/api/enrollments/student/s1").json()) == 1
        assert len(client.get("/api/enrollments/course/c1").json()) == 1
        assert client.get("/api/enrollments/student/nope").status_code == 404
        assert client.get("/api/enrollments/course/nope").status_code == 404

        dropped = client.post("/api/enrollments/e1/drop")
        assert dropped.status_code == 200
        assert dropped.json()["status"] == "DROPPED"

        drop_again = client.post("/api/enrollments/e1/drop")
        assert drop_again.status_code == 409

        missing = client.post("/api/enrollments/nope/drop")
        assert missing.status_code == 404

        # Re-enrolling after dropping reactivates the same record.
        reactivated = client.post("/api/enrollments", json={
            "student_id": "s1", "course_id": "c1",
        })
        assert reactivated.status_code == 201
        assert reactivated.json()["enrollment_id"] == "e1"
        assert reactivated.json()["status"] == "ACTIVE"

    def test_inactive_course_blocks_new_enrollments_and_assignments(self, ctx):
        client, _ = ctx
        _lecturer(client)
        _student(client)
        _student(client, user_id="s2", email="bob@uni.ac.za", number="S-2")
        _course(client)
        _enroll(client)  # s1 is enrolled before deactivation
        assert client.post("/api/courses/c1/deactivate").status_code == 200

        new_enrollment = client.post("/api/enrollments", json={
            "student_id": "s2", "course_id": "c1",
        })
        assert new_enrollment.status_code == 409

        new_assignment = client.post("/api/assignments", json={
            "lecturer_id": "l1", "course_id": "c1", "title": "Blocked",
            "description": "Should not be created.", "due_date": "2099-01-01",
            "total_marks": 10,
        })
        assert new_assignment.status_code == 409


# ---------------------------------------------------------------------------
# Assignments
# ---------------------------------------------------------------------------

class TestAssignments:
    def test_create_list_and_filter(self, seeded):
        client, _ = seeded
        draft = _assignment(client, title="Draft One")

        assert draft["status"] == "DRAFT"
        assert draft["course_id"] == "c1" and draft["lecturer_id"] == "l1"
        assert len(client.get("/api/assignments").json()) == 1
        assert len(client.get("/api/assignments/course/c1").json()) == 1
        assert len(client.get("/api/assignments/lecturer/l1").json()) == 1
        assert client.get("/api/assignments/overdue").json() == []
        assert client.get(f"/api/assignments/{draft['assignment_id']}").status_code == 200
        assert client.get("/api/assignments/nope").status_code == 404
        assert client.get("/api/assignments/course/nope").status_code == 404
        assert client.get("/api/assignments/lecturer/nope").status_code == 404

    def test_creation_errors(self, seeded, ctx):
        client, _ = seeded
        missing_lecturer = client.post("/api/assignments", json={
            "lecturer_id": "nope", "course_id": "c1", "title": "T",
            "description": "D", "due_date": "2099-01-01", "total_marks": 10,
        })
        assert missing_lecturer.status_code == 404

        missing_course = client.post("/api/assignments", json={
            "lecturer_id": "l1", "course_id": "nope", "title": "T",
            "description": "D", "due_date": "2099-01-01", "total_marks": 10,
        })
        assert missing_course.status_code == 404

        past_due = client.post("/api/assignments", json={
            "lecturer_id": "l1", "course_id": "c1", "title": "T",
            "description": "D",
            "due_date": (date.today() - timedelta(days=1)).isoformat(),
            "total_marks": 10,
        })
        assert past_due.status_code == 422

        zero_marks = client.post("/api/assignments", json={
            "lecturer_id": "l1", "course_id": "c1", "title": "T",
            "description": "D", "due_date": "2099-01-01", "total_marks": 0,
        })
        assert zero_marks.status_code == 422

    def test_update_delete_ownership_and_state(self, seeded):
        client, _ = seeded
        _lecturer(client, user_id="l2", email="other@uni.ac.za", employee="EMP002")
        draft = _assignment(client, title="Editable")

        wrong_owner = client.put(
            f"/api/assignments/{draft['assignment_id']}",
            json={"lecturer_id": "l2", "title": "Hijacked"},
        )
        assert wrong_owner.status_code == 403

        updated = client.put(
            f"/api/assignments/{draft['assignment_id']}",
            json={"lecturer_id": "l1", "title": "Renamed", "due_date": "2099-09-09"},
        )
        assert updated.status_code == 200
        assert updated.json()["title"] == "Renamed"
        assert updated.json()["due_date"] == "2099-09-09"

        past_due = client.put(
            f"/api/assignments/{draft['assignment_id']}",
            json={"lecturer_id": "l1", "due_date": "2000-01-01"},
        )
        assert past_due.status_code == 422

        missing = client.put(
            "/api/assignments/nope", json={"lecturer_id": "l1", "title": "X"}
        )
        assert missing.status_code == 404

        wrong_delete = client.delete(
            f"/api/assignments/{draft['assignment_id']}", params={"lecturer_id": "l2"}
        )
        assert wrong_delete.status_code == 403

        deleted = client.delete(
            f"/api/assignments/{draft['assignment_id']}", params={"lecturer_id": "l1"}
        )
        assert deleted.status_code == 200
        assert client.get(f"/api/assignments/{draft['assignment_id']}").status_code == 404

        missing_delete = client.delete(
            "/api/assignments/nope", params={"lecturer_id": "l1"}
        )
        assert missing_delete.status_code == 404

    def test_publish_close_lifecycle_and_guards(self, seeded):
        client, _ = seeded
        _lecturer(client, user_id="l2", email="other@uni.ac.za", employee="EMP002")
        draft = _assignment(client, title="Lifecycle")
        assignment_id = draft["assignment_id"]

        wrong_publish = client.post(
            f"/api/assignments/{assignment_id}/publish",
            json={"lecturer_id": "l2"},
        )
        assert wrong_publish.status_code == 403

        close_draft = client.post(
            f"/api/assignments/{assignment_id}/close",
            json={"lecturer_id": "l1"},
        )
        assert close_draft.status_code == 409

        published = _publish(client, assignment_id)
        assert published["status"] == "PUBLISHED"

        publish_twice = client.post(
            f"/api/assignments/{assignment_id}/publish",
            json={"lecturer_id": "l1"},
        )
        assert publish_twice.status_code == 409

        delete_published = client.delete(
            f"/api/assignments/{assignment_id}", params={"lecturer_id": "l1"}
        )
        assert delete_published.status_code == 409

        wrong_close = client.post(
            f"/api/assignments/{assignment_id}/close",
            json={"lecturer_id": "l2"},
        )
        assert wrong_close.status_code == 403

        closed = client.post(
            f"/api/assignments/{assignment_id}/close",
            json={"lecturer_id": "l1"},
        )
        assert closed.status_code == 200
        assert closed.json()["status"] == "CLOSED"

        close_twice = client.post(
            f"/api/assignments/{assignment_id}/close",
            json={"lecturer_id": "l1"},
        )
        assert close_twice.status_code == 409

        update_closed = client.put(
            f"/api/assignments/{assignment_id}",
            json={"lecturer_id": "l1", "title": "Too late"},
        )
        assert update_closed.status_code == 409

    def test_publish_and_close_missing_assignment(self, seeded):
        client, _ = seeded
        publish = client.post(
            "/api/assignments/nope/publish", json={"lecturer_id": "l1"}
        )
        assert publish.status_code == 404
        close = client.post(
            "/api/assignments/nope/close", json={"lecturer_id": "l1"}
        )
        assert close.status_code == 404

    def test_overdue_only_returns_published_past_due(self, seeded):
        client, factory = seeded
        today = _assignment(client, title="Due Today")
        _publish(client, today["assignment_id"])

        past = _assignment(client, title="Past")
        _publish(client, past["assignment_id"])
        assignment = factory.get_assignment_repository().find_by_id(past["assignment_id"])
        assignment.due_date = date.today() - timedelta(days=2)
        factory.get_assignment_repository().save(assignment)

        draft_past = _assignment(client, title="Draft Past")
        draft_obj = factory.get_assignment_repository().find_by_id(
            draft_past["assignment_id"]
        )
        draft_obj.due_date = date.today() - timedelta(days=3)
        factory.get_assignment_repository().save(draft_obj)

        overdue = client.get("/api/assignments/overdue").json()
        assert [a["title"] for a in overdue] == ["Past"]


# ---------------------------------------------------------------------------
# Submissions and grading
# ---------------------------------------------------------------------------

class TestSubmissionsAndGrading:
    def test_submission_errors_and_lists(self, seeded):
        client, _ = seeded
        draft = _assignment(client, title="Draft")

        draft_submit = client.post(
            "/api/submissions",
            params={"assignment_id": draft["assignment_id"]},
            json={"student_id": "s1", "file_url": "https://git/x"},
        )
        assert draft_submit.status_code == 422

        missing_student = client.post(
            "/api/submissions",
            params={"assignment_id": draft["assignment_id"]},
            json={"student_id": "nope", "file_url": "https://git/x"},
        )
        assert missing_student.status_code == 404

        missing_assignment = client.post(
            "/api/submissions",
            params={"assignment_id": "nope"},
            json={"student_id": "s1", "file_url": "https://git/x"},
        )
        assert missing_assignment.status_code == 404

        _student(client, user_id="s2", email="bob@uni.ac.za", number="S-2")
        published = _assignment(client, title="Published")
        _publish(client, published["assignment_id"])

        not_enrolled = client.post(
            "/api/submissions",
            params={"assignment_id": published["assignment_id"]},
            json={"student_id": "s2", "file_url": "https://git/bob"},
        )
        assert not_enrolled.status_code == 403

        submission = _submit(client, published["assignment_id"])
        assert submission["status"] == "SUBMITTED"

        duplicate = client.post(
            "/api/submissions",
            params={"assignment_id": published["assignment_id"]},
            json={"student_id": "s1", "file_url": "https://git/again"},
        )
        assert duplicate.status_code == 409

        by_assignment = client.get(
            f"/api/submissions/assignment/{published['assignment_id']}"
        )
        assert len(by_assignment.json()) == 1
        by_student = client.get("/api/submissions/student/s1")
        assert len(by_student.json()) == 1
        assert client.get(f"/api/submissions/{submission['submission_id']}").status_code == 200
        assert client.get("/api/submissions/nope").status_code == 404
        assert client.get("/api/submissions/assignment/nope").status_code == 404
        assert client.get("/api/submissions/student/nope").status_code == 404

    def test_grading_rules_and_retrieval(self, seeded):
        client, _ = seeded
        _lecturer(client, user_id="l2", email="other@uni.ac.za", employee="EMP002")
        assignment = _assignment(client, title="Grade Me", marks=100)
        _publish(client, assignment["assignment_id"])
        submission = _submit(client, assignment["assignment_id"])
        submission_id = submission["submission_id"]

        before = client.get(f"/api/submissions/{submission_id}/grade")
        assert before.status_code == 200
        assert before.json() is None

        wrong_owner = client.post(
            f"/api/submissions/{submission_id}/grade",
            json={"lecturer_id": "l2", "score": 50, "feedback": "Not mine"},
        )
        assert wrong_owner.status_code == 403

        too_high = client.post(
            f"/api/submissions/{submission_id}/grade",
            json={"lecturer_id": "l1", "score": 101, "feedback": "Too high"},
        )
        assert too_high.status_code == 422

        negative = client.post(
            f"/api/submissions/{submission_id}/grade",
            json={"lecturer_id": "l1", "score": -1, "feedback": "Negative"},
        )
        assert negative.status_code == 422

        graded = client.post(
            f"/api/submissions/{submission_id}/grade",
            json={"lecturer_id": "l1", "score": 88, "feedback": "Nice work."},
        )
        assert graded.status_code == 201
        assert graded.json()["score"] == 88
        assert graded.json()["percentage"] == 88.0

        fetched = client.get(f"/api/submissions/{submission_id}/grade")
        assert fetched.status_code == 200
        assert fetched.json()["score"] == 88

        updated_submission = client.get(f"/api/submissions/{submission_id}").json()
        assert updated_submission["status"] == "GRADED"

        regrade = client.post(
            f"/api/submissions/{submission_id}/grade",
            json={"lecturer_id": "l1", "score": 90, "feedback": "Again"},
        )
        assert regrade.status_code == 409

        missing = client.post(
            "/api/submissions/nope/grade",
            json={"lecturer_id": "l1", "score": 1, "feedback": "x"},
        )
        assert missing.status_code == 404
        assert client.get("/api/submissions/nope/grade").status_code == 404

    def test_late_submission_is_marked_late_and_gradable(self, seeded):
        client, factory = seeded
        assignment = _assignment(client, title="Late Window")
        _publish(client, assignment["assignment_id"])
        stored = factory.get_assignment_repository().find_by_id(assignment["assignment_id"])
        stored.due_date = date.today() - timedelta(days=1)
        factory.get_assignment_repository().save(stored)

        submission = _submit(client, assignment["assignment_id"])
        assert submission["status"] == "LATE"

        graded = client.post(
            f"/api/submissions/{submission['submission_id']}/grade",
            json={"lecturer_id": "l1", "score": 70, "feedback": "Late but fine."},
        )
        assert graded.status_code == 201


# ---------------------------------------------------------------------------
# Demo seeding
# ---------------------------------------------------------------------------

class TestDemoSeed:
    def test_seed_demo_is_idempotent_and_credentials_work(self, ctx):
        client, factory = ctx
        from api.seed_demo import seed_demo

        seed_demo(factory)
        seed_demo(factory)

        assert len(client.get("/api/users/lecturers").json()) == 1
        assert len(client.get("/api/users/students").json()) == 1
        assert len(client.get("/api/courses").json()) == 2
        assert len(client.get("/api/assignments").json()) == 2
        assert len(client.get("/api/enrollments/student/s_demo").json()) == 2

        login = client.post("/api/users/login", json={
            "email": "demo.student@tracker.local",
            "password": "demo123",
            "role": "STUDENT",
        })
        assert login.status_code == 200
        assert login.json()["user_id"] == "s_demo"
