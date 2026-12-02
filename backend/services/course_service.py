"""
services/course_service.py — Course Service
Student Assignment Tracker

Business logic for the course catalogue. Courses own assignments and connect
to students through enrollments.
"""

from __future__ import annotations

from typing import List, TYPE_CHECKING

from services.base import (
    BaseService, NotFoundError, ValidationError, ConflictError,
)

if TYPE_CHECKING:
    from repositories.factory.repository_factory import RepositoryFactory
    from src.course import Course


class CourseService(BaseService):
    def __init__(self, repository_factory: "RepositoryFactory"):
        self._factory = repository_factory
        self._course_repo = repository_factory.get_course_repository()

    def create_course(
        self,
        course_id: str,
        course_name: str,
        course_code: str,
        credit_hours: int = 15,
    ) -> "Course":
        self._require(course_id, "course_id")
        self._require(course_name, "course_name")
        self._require(course_code, "course_code")
        self._require_positive(credit_hours, "credit_hours")

        if self._course_repo.exists(course_id):
            raise ConflictError(f"Course '{course_id}' already exists.")
        if self._course_repo.find_by_code(course_code):
            raise ConflictError(f"Course code '{course_code}' is already in use.")

        from src.course import Course

        course = Course(course_id, course_name, course_code, credit_hours)
        self._course_repo.save(course)
        return course

    def get_course(self, course_id: str) -> "Course":
        self._require(course_id, "course_id")
        course = self._course_repo.find_by_id(course_id)
        if not course:
            raise NotFoundError("Course", course_id)
        return course

    def list_courses(self, active_only: bool = False) -> List["Course"]:
        return (
            self._course_repo.find_active()
            if active_only
            else self._course_repo.find_all()
        )

    def deactivate_course(self, course_id: str) -> "Course":
        course = self.get_course(course_id)
        course.deactivate()
        self._course_repo.save(course)
        return course
