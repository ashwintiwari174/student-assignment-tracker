"""
repositories/database/__init__.py
Student Assignment Tracker — Database Repositories

``mongodb.py`` contains the production MongoDB implementation.
``stubs.py`` is retained for backwards compatibility and documents the
original database abstraction exercise.
"""

from repositories.database.mongodb import (
    MongoStore,
    MongoStudentRepository,
    MongoLecturerRepository,
    MongoCourseRepository,
    MongoAssignmentRepository,
    MongoSubmissionRepository,
    MongoGradeRepository,
    MongoNotificationRepository,
    MongoEnrollmentRepository,
)
from repositories.database.stubs import (
    DatabaseStudentRepository,
    DatabaseLecturerRepository,
    DatabaseCourseRepository,
    DatabaseAssignmentRepository,
    DatabaseSubmissionRepository,
    DatabaseGradeRepository,
    DatabaseNotificationRepository,
    DatabaseEnrollmentRepository,
)

__all__ = [
    "MongoStore",
    "MongoStudentRepository",
    "MongoLecturerRepository",
    "MongoCourseRepository",
    "MongoAssignmentRepository",
    "MongoSubmissionRepository",
    "MongoGradeRepository",
    "MongoNotificationRepository",
    "MongoEnrollmentRepository",
    "DatabaseStudentRepository",
    "DatabaseLecturerRepository",
    "DatabaseCourseRepository",
    "DatabaseAssignmentRepository",
    "DatabaseSubmissionRepository",
    "DatabaseGradeRepository",
    "DatabaseNotificationRepository",
    "DatabaseEnrollmentRepository",
]