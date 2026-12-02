"""
services/enrollment_service.py — Enrollment Service
Student Assignment Tracker

Resolves the Student ↔ Course many-to-many relationship and enforces the
one-enrollment-per-student-per-course rule.
"""

from __future__ import annotations

import uuid
from typing import List, TYPE_CHECKING

from services.base import (
    BaseService, NotFoundError, ValidationError, ConflictError,
)

if TYPE_CHECKING:
    from repositories.factory.repository_factory import RepositoryFactory
    from src.enrollment import Enrollment


class EnrollmentService(BaseService):
    def __init__(self, repository_factory: "RepositoryFactory"):
        self._factory = repository_factory
        self._enrollment_repo = repository_factory.get_enrollment_repository()
        self._student_repo = repository_factory.get_student_repository()
        self._course_repo = repository_factory.get_course_repository()

    def enroll(
        self,
        student_id: str,
        course_id: str,
        enrollment_id: str | None = None,
    ) -> "Enrollment":
        self._require(student_id, "student_id")
        self._require(course_id, "course_id")

        student = self._student_repo.find_by_id(student_id)
        if not student:
            raise NotFoundError("Student", student_id)

        course = self._course_repo.find_by_id(course_id)
        if not course:
            raise NotFoundError("Course", course_id)

        if not course.is_active:
            raise ConflictError(f"Course '{course_id}' is inactive.")

        existing = self._enrollment_repo.find_by_student_and_course(
            student_id, course_id
        )
        if existing:
            if existing.status == "ACTIVE":
                raise ConflictError(
                    f"Student '{student_id}' is already enrolled in "
                    f"course '{course_id}'."
                )
            existing._status = "ACTIVE"
            self._enrollment_repo.save(existing)
            return existing

        from src.enrollment import Enrollment

        enrollment = Enrollment(
            enrollment_id or f"e_{uuid.uuid4().hex[:12]}",
            student,
            course,
        )
        self._enrollment_repo.save(enrollment)
        return enrollment

    def get_enrollment(self, enrollment_id: str) -> "Enrollment":
        self._require(enrollment_id, "enrollment_id")
        enrollment = self._enrollment_repo.find_by_id(enrollment_id)
        if not enrollment:
            raise NotFoundError("Enrollment", enrollment_id)
        return enrollment

    def list_for_student(self, student_id: str) -> List["Enrollment"]:
        self._require(student_id, "student_id")
        if not self._student_repo.find_by_id(student_id):
            raise NotFoundError("Student", student_id)
        return self._enrollment_repo.find_by_student(student_id)

    def list_for_course(self, course_id: str) -> List["Enrollment"]:
        self._require(course_id, "course_id")
        if not self._course_repo.find_by_id(course_id):
            raise NotFoundError("Course", course_id)
        return self._enrollment_repo.find_by_course(course_id)

    def drop(self, enrollment_id: str) -> "Enrollment":
        enrollment = self.get_enrollment(enrollment_id)
        if enrollment.status != "ACTIVE":
            raise ConflictError(
                f"Enrollment is '{enrollment.status}' — only ACTIVE "
                f"enrollments can be dropped."
            )
        enrollment.drop()
        self._enrollment_repo.save(enrollment)
        return enrollment
