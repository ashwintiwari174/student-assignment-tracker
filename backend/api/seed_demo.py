"""
api/seed_demo.py — Development-only demo data seeder
Student Assignment Tracker

Courses and enrollments can also be created through the API. This seeder is
still useful for getting a populated environment in one step; it works with
every storage backend, including MongoDB.

This module is imported ONLY when SEED_DEMO=1 is set in the environment:

    SEED_DEMO=1 uvicorn api.main:app --reload

It is idempotent, touches no existing routes or business rules, and is
never executed by the test suite.

Demo accounts:
    Lecturer  demo.lecturer@tracker.local / demo123
    Student   demo.student@tracker.local  / demo123
"""

from __future__ import annotations

from datetime import date, timedelta

from services.user_service import UserService
from services.assignment_service import AssignmentService
from services.base import ConflictError, NotFoundError, ValidationError
from src.course import Course
from src.enrollment import Enrollment

LECTURER_ID = "l_demo"
STUDENT_ID = "s_demo"

COURSES = (
    ("c1", "Software Engineering", "CS301", 15),
    ("c2", "Database Systems", "CS302", 12),
)


def _ensure_lecturer(user_service: UserService):
    try:
        return user_service.get_lecturer(LECTURER_ID)
    except NotFoundError:
        try:
            return user_service.register_lecturer(
                LECTURER_ID,
                "Dr Demo Lecturer",
                "demo.lecturer@tracker.local",
                "demo123",
                "Computer Science",
                "EMP-DEMO-001",
            )
        except (ConflictError, ValidationError):
            return user_service.get_lecturer(LECTURER_ID)


def _ensure_student(user_service: UserService):
    try:
        return user_service.get_student(STUDENT_ID)
    except NotFoundError:
        try:
            return user_service.register_student(
                STUDENT_ID,
                "Demo Student",
                "demo.student@tracker.local",
                "demo123",
                "219000001",
                2,
            )
        except (ConflictError, ValidationError):
            return user_service.get_student(STUDENT_ID)


def _ensure_courses(factory):
    course_repo = factory.get_course_repository()
    courses = []
    for course_id, name, code, credits in COURSES:
        course = course_repo.find_by_id(course_id)
        if not course:
            course = Course(course_id, name, code, credits)
            course_repo.save(course)
        courses.append(course)
    return courses


def _ensure_enrollments(factory, student, courses):
    enrollment_repo = factory.get_enrollment_repository()
    for index, course in enumerate(courses, start=1):
        existing = enrollment_repo.find_by_student_and_course(
            student.user_id, course.course_id
        )
        if not existing:
            enrollment_repo.save(
                Enrollment(f"e_demo_{index}", student, course)
            )


def _ensure_assignments(assignment_service: AssignmentService, lecturer_id: str):
    try:
        existing = {
            a.title: a
            for a in assignment_service.get_assignments_for_lecturer(lecturer_id)
        }
    except NotFoundError:
        return

    published_title = "Sprint 1 - Domain Model & Architecture"
    if published_title not in existing:
        created = assignment_service.create_assignment(
            lecturer_id,
            "c1",
            published_title,
            "Produce a domain model, class diagram, and short architecture note "
            "for the Student Assignment Tracker. Submit a link to your repository.",
            date.today() + timedelta(days=10),
            100,
        )
        assignment_service.publish_assignment(created.assignment_id, lecturer_id)

    draft_title = "Sprint 2 - API Integration Report"
    if draft_title not in existing:
        assignment_service.create_assignment(
            lecturer_id,
            "c2",
            draft_title,
            "Document the REST endpoints you integrated, including request and "
            "response examples and error handling notes.",
            date.today() + timedelta(days=21),
            50,
        )


def seed_demo(factory) -> None:
    """Populate demo users, courses, enrollments, and assignments once."""
    user_service = UserService(factory)
    assignment_service = AssignmentService(factory)

    lecturer = _ensure_lecturer(user_service)
    student = _ensure_student(user_service)
    courses = _ensure_courses(factory)
    _ensure_enrollments(factory, student, courses)
    _ensure_assignments(assignment_service, lecturer.user_id)

    print(
        "\n[SEED_DEMO] Demo data ready —\n"
        "  Lecturer: demo.lecturer@tracker.local / demo123\n"
        "  Student:  demo.student@tracker.local  / demo123\n"
    )
