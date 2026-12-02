"""
repositories/database/mongodb.py — MongoDB Repository Implementations
Student Assignment Tracker

A complete MongoDB-backed implementation of every repository interface.

Design
------
Each entity is stored as a *flat* document in its own collection.  Related
entities are linked by ID (for example an assignment stores ``lecturer_id``
and ``course_id``) rather than by embedding whole object graphs.  When a
document is read it is re-hydrated into the original domain object, so the
service and API layers keep working with real ``Student``, ``Assignment``
objects — no caller changes are needed.

A shared :class:`MongoStore` owns:

* one ``MongoClient`` / database,
* one repository instance per entity (shared cache, like the other backends),
* an identity map so a hydrated graph is internally consistent.

Configuration
-------------
``MONGODB_URI``  — connection string (required for real use)
``MONGODB_DB``   — database name (default ``student_assignment_tracker``)

Passwords are never stored in plain text.  The domain object exposes only its
SHA-256 hash (``User._password_hash``) and that hash is what is persisted here.
"""

from __future__ import annotations

import re
import threading
from datetime import date, datetime
from typing import TYPE_CHECKING, Dict, List, Optional, Tuple

from repositories.base import Repository
from repositories.interfaces import (
    StudentRepository,
    LecturerRepository,
    CourseRepository,
    AssignmentRepository,
    SubmissionRepository,
    GradeRepository,
    NotificationRepository,
    EnrollmentRepository,
)

if TYPE_CHECKING:
    from pymongo.database import Database
    from src.student import Student
    from src.lecturer import Lecturer
    from src.course import Course
    from src.assignment import Assignment
    from src.submission import Submission
    from src.grade import Grade
    from src.notification import Notification
    from src.enrollment import Enrollment


DEFAULT_DB_NAME = "student_assignment_tracker"
DEFAULT_URI = "mongodb://localhost:27017"


# ---------------------------------------------------------------------------
# BSON helpers
# ---------------------------------------------------------------------------

def _as_date_str(value) -> str:
    """Serialise ``date``/``datetime``/ISO string to a BSON-safe string."""
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return str(value)


def _to_date(value, default: Optional[date] = None) -> Optional[date]:
    """Parse a stored ISO date string back into ``datetime.date``."""
    if value is None:
        return default
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        return default


def _to_datetime(value, default: Optional[datetime] = None) -> Optional[datetime]:
    """Parse a stored ISO datetime string back into ``datetime``."""
    if value is None:
        return default
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime(value.year, value.month, value.day)
    try:
        return datetime.fromisoformat(str(value))
    except ValueError:
        return default


# ---------------------------------------------------------------------------
# Shared Mongo store
# ---------------------------------------------------------------------------

class MongoStore:
    """Owns the Mongo client, database, repository instances and identity map."""

    COLLECTIONS: Dict[str, str] = {
        "student": "students",
        "lecturer": "lecturers",
        "course": "courses",
        "assignment": "assignments",
        "submission": "submissions",
        "grade": "grades",
        "notification": "notifications",
        "enrollment": "enrollments",
    }

    def __init__(self, uri: Optional[str] = None, db_name: Optional[str] = None,
                 client=None):
        import os

        self.uri = uri or os.environ.get("MONGODB_URI") or DEFAULT_URI
        self.db_name = db_name or os.environ.get("MONGODB_DB") or DEFAULT_DB_NAME

        if client is None:
            from pymongo import MongoClient

            self.client = MongoClient(
                self.uri,
                serverSelectionTimeoutMS=int(
                    os.environ.get("MONGODB_TIMEOUT_MS", "15000")
                ),
                tz_aware=False,
            )
        else:
            self.client = client
        self.db: "Database" = self.client[self.db_name]

        self._repos: Dict[str, Repository] = {}
        self._identity: Dict[Tuple[str, str], object] = {}
        self._linking: set = set()  # Guards against recursive hydration cycles
        self._lock = threading.RLock()

        self._ensure_indexes()

    # -- infrastructure -------------------------------------------------- #

    def _ensure_indexes(self) -> None:
        """Create unique indexes on the public ID field of every collection."""
        indexes = {
            "student": "user_id",
            "lecturer": "user_id",
            "course": "course_id",
            "assignment": "assignment_id",
            "submission": "submission_id",
            "grade": "grade_id",
            "notification": "notification_id",
            "enrollment": "enrollment_id",
        }
        for kind, field in indexes.items():
            try:
                self.db[self.COLLECTIONS[kind]].create_index(field, unique=True)
            except Exception:
                # Index creation is best-effort — the app still works with an
                # existing collection or a restricted Atlas user.
                pass

    def collection(self, kind: str):
        return self.db[self.COLLECTIONS[kind]]

    def repo(self, kind: str):
        with self._lock:
            if kind not in self._repos:
                if kind == "student":
                    self._repos[kind] = MongoStudentRepository(self)
                elif kind == "lecturer":
                    self._repos[kind] = MongoLecturerRepository(self)
                elif kind == "course":
                    self._repos[kind] = MongoCourseRepository(self)
                elif kind == "assignment":
                    self._repos[kind] = MongoAssignmentRepository(self)
                elif kind == "submission":
                    self._repos[kind] = MongoSubmissionRepository(self)
                elif kind == "grade":
                    self._repos[kind] = MongoGradeRepository(self)
                elif kind == "notification":
                    self._repos[kind] = MongoNotificationRepository(self)
                elif kind == "enrollment":
                    self._repos[kind] = MongoEnrollmentRepository(self)
                else:  # pragma: no cover - defensive
                    raise ValueError(f"Unknown repository kind '{kind}'.")
            return self._repos[kind]

    # -- identity map ---------------------------------------------------- #

    def cached(self, kind: str, entity_id: str):
        with self._lock:
            return self._identity.get((kind, entity_id))

    def remember(self, kind: str, entity_id: str, entity) -> None:
        with self._lock:
            self._identity[(kind, entity_id)] = entity

    def forget(self, kind: str, entity_id: str) -> None:
        with self._lock:
            self._identity.pop((kind, entity_id), None)

    def clear(self) -> None:
        """Drop every collection (used by the integration test harness)."""
        for name in self.COLLECTIONS.values():
            self.db[name].delete_many({})
        with self._lock:
            self._identity.clear()

    def ping(self) -> bool:
        try:
            self.client.admin.command("ping")
            return True
        except Exception:
            return False

    def close(self) -> None:
        try:
            self.client.close()
        except Exception:
            pass

    def __repr__(self) -> str:
        return f"MongoStore(db={self.db_name!r})"


# ---------------------------------------------------------------------------
# Generic Mongo repository
# ---------------------------------------------------------------------------

class MongoRepository(Repository):
    """Shared CRUD implementation for every Mongo-backed repository."""

    kind: str = ""
    id_field: str = ""

    def __init__(self, store: MongoStore):
        self._store = store
        self._collection = store.collection(self.kind)

    # -- subclass hooks -------------------------------------------------- #

    def _serialize(self, entity) -> dict:  # pragma: no cover - abstract
        raise NotImplementedError

    def _create(self, doc: dict):  # pragma: no cover - abstract
        raise NotImplementedError

    def _link(self, entity, doc: dict) -> None:
        """Hydrate relationships after the entity has been cached."""

    def _after_save(self, entity) -> None:
        """Persist any side-effect entities triggered by a domain operation."""

    def _refresh(self, entity, doc: dict) -> None:
        """Update an existing cached entity from the latest document."""

    # -- generic CRUD ---------------------------------------------------- #

    def save(self, entity) -> None:
        doc = self._serialize(entity)
        entity_id = doc["_id"]
        self._collection.replace_one({"_id": entity_id}, doc, upsert=True)
        self._store.remember(self.kind, entity_id, entity)
        self._after_save(entity)

    def _safe_link(self, entity, doc: dict) -> None:
        """Hydrate relationships once per entity, guarding against cycles."""
        key = (self.kind, doc.get("_id"))
        with self._store._lock:
            if key in self._store._linking:
                return
            self._store._linking.add(key)
        try:
            self._link(entity, doc)
        finally:
            with self._store._lock:
                self._store._linking.discard(key)

    def find_by_id(self, entity_id):
        cached = self._store.cached(self.kind, entity_id)
        doc = self._collection.find_one({"_id": entity_id})
        if not doc:
            if cached is not None:
                self._store.forget(self.kind, entity_id)
            return None
        if cached is not None:
            self._refresh(cached, doc)
            self._safe_link(cached, doc)
            return cached
        entity = self._create(doc)
        self._store.remember(self.kind, entity_id, entity)
        self._safe_link(entity, doc)
        return entity

    def find_all(self) -> List:
        return [self._deserialize(doc) for doc in self._collection.find({})]

    def _deserialize(self, doc: dict):
        entity_id = doc["_id"]
        cached = self._store.cached(self.kind, entity_id)
        if cached is not None:
            self._refresh(cached, doc)
            self._safe_link(cached, doc)
            return cached
        entity = self._create(doc)
        self._store.remember(self.kind, entity_id, entity)
        self._safe_link(entity, doc)
        return entity

    def delete(self, entity_id) -> None:
        result = self._collection.delete_one({"_id": entity_id})
        if result.deleted_count == 0:
            raise KeyError(f"No entity with id '{entity_id}' found.")
        self._store.forget(self.kind, entity_id)

    def exists(self, entity_id) -> bool:
        return self._collection.count_documents({"_id": entity_id}, limit=1) > 0

    def count(self) -> int:
        return self._collection.count_documents({})

    # -- convenience ----------------------------------------------------- #

    def _find_one(self, query: dict):
        doc = self._collection.find_one(query)
        return self._deserialize(doc) if doc else None

    def _find_many(self, query: Optional[dict] = None) -> List:
        return [self._deserialize(doc) for doc in self._collection.find(query or {})]


# ---------------------------------------------------------------------------
# Student
# ---------------------------------------------------------------------------

class MongoStudentRepository(MongoRepository, StudentRepository):
    kind = "student"
    id_field = "user_id"

    def _serialize(self, entity: "Student") -> dict:
        return {
            "_id": entity.user_id,
            "user_id": entity.user_id,
            "name": entity.name,
            "email": entity.email,
            "password_hash": entity._password_hash,
            "role": entity.role,
            "is_active": entity.is_active,
            "student_number": entity.student_number,
            "year_of_study": entity.year_of_study,
        }

    def _create(self, doc: dict) -> "Student":
        from src.student import Student

        student = Student.__new__(Student)
        self._refresh(student, doc, create=True)
        student._enrollments = []
        student._submissions = []
        student._notifications = []
        return student

    def _refresh(self, student: "Student", doc: dict, create: bool = False) -> None:
        student._user_id = doc.get("user_id", doc.get("_id"))
        student._name = doc.get("name", "")
        student._email = doc.get("email", "")
        student._password_hash = doc.get("password_hash", "")
        student._role = doc.get("role", "STUDENT")
        student._is_active = bool(doc.get("is_active", True))
        student._student_number = doc.get("student_number", "")
        student._year_of_study = int(doc.get("year_of_study", 1))
        if create:
            return

    def _link(self, student: "Student", doc: dict) -> None:
        # Rebuild the student's in-memory aggregates so domain methods such as
        # get_enrollments() and notifications behave like the other backends.
        enrollment_repo = self._store.repo("enrollment")
        rows = list(
            self._store.collection("enrollment").find({"student_id": student.user_id})
        )
        student._enrollments = [enrollment_repo._deserialize(row) for row in rows]

        submission_repo = self._store.repo("submission")
        rows = list(
            self._store.collection("submission").find({"student_id": student.user_id})
        )
        student._submissions = [submission_repo._deserialize(row) for row in rows]

        notification_repo = self._store.repo("notification")
        rows = list(
            self._store.collection("notification").find({"student_id": student.user_id})
        )
        student._notifications = [notification_repo._deserialize(row) for row in rows]

    def find_by_student_number(self, student_number: str) -> Optional["Student"]:
        return self._find_one({"student_number": student_number})

    def find_by_course(self, course_id: str) -> List["Student"]:
        ids = [
            row["student_id"]
            for row in self._store.collection("enrollment").find(
                {"course_id": course_id, "status": "ACTIVE"}
            )
        ]
        return [student for sid in ids if (student := self.find_by_id(sid))]


# ---------------------------------------------------------------------------
# Lecturer
# ---------------------------------------------------------------------------

class MongoLecturerRepository(MongoRepository, LecturerRepository):
    kind = "lecturer"
    id_field = "user_id"

    def _serialize(self, entity: "Lecturer") -> dict:
        return {
            "_id": entity.user_id,
            "user_id": entity.user_id,
            "name": entity.name,
            "email": entity.email,
            "password_hash": entity._password_hash,
            "role": entity.role,
            "is_active": entity.is_active,
            "department": entity.department,
            "employee_number": entity.employee_number,
        }

    def _create(self, doc: dict) -> "Lecturer":
        from src.lecturer import Lecturer

        lecturer = Lecturer.__new__(Lecturer)
        self._refresh(lecturer, doc)
        lecturer._assignments = []
        return lecturer

    def _refresh(self, lecturer: "Lecturer", doc: dict, create: bool = False) -> None:
        lecturer._user_id = doc.get("user_id", doc.get("_id"))
        lecturer._name = doc.get("name", "")
        lecturer._email = doc.get("email", "")
        lecturer._password_hash = doc.get("password_hash", "")
        lecturer._role = doc.get("role", "LECTURER")
        lecturer._is_active = bool(doc.get("is_active", True))
        lecturer._department = doc.get("department", "")
        lecturer._employee_number = doc.get("employee_number", "")
        if create:
            return

    def _link(self, lecturer: "Lecturer", doc: dict) -> None:
        # Keep the lecturer's aggregate in sync so Lecturer.create_assignment()
        # does not generate an ID that collides with an existing assignment.
        assignment_repo = self._store.repo("assignment")
        rows = list(
            self._store.collection("assignment").find(
                {"lecturer_id": lecturer.user_id}
            )
        )
        lecturer._assignments = [
            assignment_repo._deserialize(row) for row in rows
        ]

    def find_by_department(self, department: str) -> List["Lecturer"]:
        pattern = re.compile(f"^{re.escape(department)}$", re.IGNORECASE)
        return self._find_many({"department": pattern})

    def find_by_employee_number(self, employee_number: str) -> Optional["Lecturer"]:
        return self._find_one({"employee_number": employee_number})


# ---------------------------------------------------------------------------
# Course
# ---------------------------------------------------------------------------

class MongoCourseRepository(MongoRepository, CourseRepository):
    kind = "course"
    id_field = "course_id"

    def _serialize(self, entity: "Course") -> dict:
        return {
            "_id": entity.course_id,
            "course_id": entity.course_id,
            "course_name": entity.course_name,
            "course_code": entity.course_code,
            "credit_hours": entity.credit_hours,
            "is_active": entity.is_active,
        }

    def _create(self, doc: dict) -> "Course":
        from src.course import Course

        course = Course.__new__(Course)
        self._refresh(course, doc)
        course._assignments = []
        course._enrollments = []
        return course

    def _refresh(self, course: "Course", doc: dict, create: bool = False) -> None:
        course._course_id = doc.get("course_id", doc.get("_id"))
        course._course_name = doc.get("course_name", "")
        course._course_code = doc.get("course_code", "")
        course._credit_hours = int(doc.get("credit_hours", 15))
        course._is_active = bool(doc.get("is_active", True))
        if create:
            return

    def _link(self, course: "Course", doc: dict) -> None:
        # Enrollments are needed by Assignment.publish() to create notifications,
        # so rebuild them from the source of truth on every read. The identity
        # guard in MongoRepository._safe_link prevents recursive hydration.
        repo = self._store.repo("enrollment")
        rows = list(
            self._store.collection("enrollment").find({"course_id": course.course_id})
        )
        enrollments = [repo._deserialize(row) for row in rows]
        course._enrollments = []
        course._enrollments.extend(enrollments)

        assignment_repo = self._store.repo("assignment")
        rows = list(
            self._store.collection("assignment").find({"course_id": course.course_id})
        )
        course._assignments = [
            assignment_repo._deserialize(row) for row in rows
        ]

    def find_by_code(self, course_code: str) -> Optional["Course"]:
        return self._find_one({"course_code": course_code})

    def find_active(self) -> List["Course"]:
        return self._find_many({"is_active": True})


# ---------------------------------------------------------------------------
# Assignment
# ---------------------------------------------------------------------------

class MongoAssignmentRepository(MongoRepository, AssignmentRepository):
    kind = "assignment"
    id_field = "assignment_id"

    def _serialize(self, entity: "Assignment") -> dict:
        return {
            "_id": entity.assignment_id,
            "assignment_id": entity.assignment_id,
            "title": entity.title,
            "description": entity.description,
            "due_date": _as_date_str(entity.due_date),
            "total_marks": entity.total_marks,
            "status": entity.status,
            "lecturer_id": entity._lecturer.user_id,
            "course_id": entity.course.course_id,
        }

    def _create(self, doc: dict) -> "Assignment":
        from src.assignment import Assignment

        assignment = Assignment.__new__(Assignment)
        self._refresh(assignment, doc)
        assignment._lecturer = None
        assignment._course = None
        assignment._submissions = []
        assignment._notifications = []
        return assignment

    def _refresh(self, assignment: "Assignment", doc: dict, create: bool = False) -> None:
        assignment._assignment_id = doc.get("assignment_id", doc.get("_id"))
        assignment._title = doc.get("title", "")
        assignment._description = doc.get("description", "")
        assignment._due_date = _to_date(doc.get("due_date"), date.today())
        assignment._total_marks = int(doc.get("total_marks", 0))
        assignment._status = doc.get("status", "DRAFT")
        if create:
            return

    def _link(self, assignment: "Assignment", doc: dict) -> None:
        assignment._lecturer = self._store.repo("lecturer").find_by_id(
            doc.get("lecturer_id")
        )
        assignment._course = self._store.repo("course").find_by_id(
            doc.get("course_id")
        )
        submission_repo = self._store.repo("submission")
        rows = list(
            self._store.collection("submission").find(
                {"assignment_id": assignment.assignment_id}
            )
        )
        assignment._submissions = [
            submission_repo._deserialize(row) for row in rows
        ]

    def _after_save(self, entity: "Assignment") -> None:
        # Publishing an assignment creates DEADLINE notifications.
        notification_repo = self._store.repo("notification")
        for notification in getattr(entity, "_notifications", []):
            notification_repo.save(notification)

    def find_by_course(self, course_id: str) -> List["Assignment"]:
        return self._find_many({"course_id": course_id})

    def find_by_lecturer(self, lecturer_id: str) -> List["Assignment"]:
        return self._find_many({"lecturer_id": lecturer_id})

    def find_by_status(self, status: str) -> List["Assignment"]:
        return self._find_many({"status": status.upper()})

    def find_overdue(self) -> List["Assignment"]:
        # ISO dates sort lexicographically, so this comparison is valid.
        return self._find_many(
            {"status": "PUBLISHED", "due_date": {"$lt": date.today().isoformat()}}
        )


# ---------------------------------------------------------------------------
# Submission
# ---------------------------------------------------------------------------

class MongoSubmissionRepository(MongoRepository, SubmissionRepository):
    kind = "submission"
    id_field = "submission_id"

    def _serialize(self, entity: "Submission") -> dict:
        return {
            "_id": entity.submission_id,
            "submission_id": entity.submission_id,
            "student_id": entity.student.user_id,
            "assignment_id": entity.assignment.assignment_id,
            "submission_date": _as_date_str(entity.submission_date),
            "file_url": entity.file_url,
            "status": entity.status,
        }

    def _create(self, doc: dict) -> "Submission":
        from src.submission import Submission

        submission = Submission.__new__(Submission)
        self._refresh(submission, doc)
        submission._student = None
        submission._assignment = None
        submission._grade = None
        return submission

    def _refresh(self, submission: "Submission", doc: dict, create: bool = False) -> None:
        submission._submission_id = doc.get("submission_id", doc.get("_id"))
        submission._file_url = doc.get("file_url", "")
        submission._status = doc.get("status", "SUBMITTED")
        submission._submission_date = _to_datetime(
            doc.get("submission_date"), datetime.now()
        )
        if create:
            return

    def _link(self, submission: "Submission", doc: dict) -> None:
        submission._student = self._store.repo("student").find_by_id(
            doc.get("student_id")
        )
        submission._assignment = self._store.repo("assignment").find_by_id(
            doc.get("assignment_id")
        )
        grade_doc = self._store.collection("grade").find_one(
            {"submission_id": submission.submission_id}
        )
        submission._grade = (
            self._store.repo("grade")._deserialize(grade_doc) if grade_doc else None
        )

    def _after_save(self, entity: "Submission") -> None:
        # Grading produces a GRADE notification on the student object.
        notification_repo = self._store.repo("notification")
        student = getattr(entity, "student", None)
        for notification in getattr(student, "_notifications", []) if student else []:
            notification_repo.save(notification)

    def find_by_student(self, student_id: str) -> List["Submission"]:
        return self._find_many({"student_id": student_id})

    def find_by_assignment(self, assignment_id: str) -> List["Submission"]:
        return self._find_many({"assignment_id": assignment_id})

    def find_by_status(self, status: str) -> List["Submission"]:
        return self._find_many({"status": status.upper()})

    def find_by_student_and_assignment(
        self, student_id: str, assignment_id: str
    ) -> Optional["Submission"]:
        return self._find_one(
            {"student_id": student_id, "assignment_id": assignment_id}
        )


# ---------------------------------------------------------------------------
# Grade
# ---------------------------------------------------------------------------

class MongoGradeRepository(MongoRepository, GradeRepository):
    kind = "grade"
    id_field = "grade_id"

    def _serialize(self, entity: "Grade") -> dict:
        return {
            "_id": entity.grade_id,
            "grade_id": entity.grade_id,
            "submission_id": entity._submission.submission_id,
            "score": entity.score,
            "feedback": entity.feedback,
            "graded_date": _as_date_str(entity.graded_date),
        }

    def _create(self, doc: dict) -> "Grade":
        from src.grade import Grade

        grade = Grade.__new__(Grade)
        self._refresh(grade, doc)
        grade._submission = None
        return grade

    def _refresh(self, grade: "Grade", doc: dict, create: bool = False) -> None:
        grade._grade_id = doc.get("grade_id", doc.get("_id"))
        grade._score = float(doc.get("score", 0))
        grade._feedback = doc.get("feedback", "")
        grade._graded_date = _to_date(doc.get("graded_date"), date.today())
        if create:
            return

    def _link(self, grade: "Grade", doc: dict) -> None:
        grade._submission = self._store.repo("submission").find_by_id(
            doc.get("submission_id")
        )

    def find_by_submission(self, submission_id: str) -> Optional["Grade"]:
        return self._find_one({"submission_id": submission_id})

    def find_by_student(self, student_id: str) -> List["Grade"]:
        submission_ids = [
            row["_id"]
            for row in self._store.collection("submission").find(
                {"student_id": student_id}, {"_id": 1}
            )
        ]
        if not submission_ids:
            return []
        return self._find_many({"submission_id": {"$in": submission_ids}})


# ---------------------------------------------------------------------------
# Notification
# ---------------------------------------------------------------------------

class MongoNotificationRepository(MongoRepository, NotificationRepository):
    kind = "notification"
    id_field = "notification_id"

    def _serialize(self, entity: "Notification") -> dict:
        source = getattr(entity, "_source", None)
        source_type = type(source).__name__ if source is not None else None
        source_id = None
        if source is not None:
            source_id = getattr(source, "assignment_id", None) or getattr(
                source, "submission_id", None
            )
        return {
            "_id": entity.notification_id,
            "notification_id": entity.notification_id,
            "message": entity.message,
            "trigger_type": entity.trigger_type,
            "sent_date": _as_date_str(entity.sent_date),
            "status": entity.get_status(),
            "source_type": source_type,
            "source_id": source_id,
            "student_id": getattr(entity, "_student_id", None),
        }

    def _create(self, doc: dict) -> "Notification":
        from src.notification import Notification

        notification = Notification.__new__(Notification)
        self._refresh(notification, doc)
        notification._source = None
        notification._student_id = doc.get("student_id")
        return notification

    def _refresh(self, notification: "Notification", doc: dict, create: bool = False) -> None:
        notification._notification_id = doc.get(
            "notification_id", doc.get("_id")
        )
        notification._message = doc.get("message", "")
        notification._trigger_type = doc.get("trigger_type", "DEADLINE")
        notification._sent_date = _to_datetime(
            doc.get("sent_date"), datetime.now()
        )
        notification._status = doc.get("status", "UNREAD")
        notification._student_id = doc.get("student_id")
        if create:
            return

    def find_by_student(self, student_id: str) -> List["Notification"]:
        return self._find_many({"student_id": student_id})

    def find_unread_by_student(self, student_id: str) -> List["Notification"]:
        return self._find_many({"student_id": student_id, "status": "UNREAD"})

    def find_by_trigger_type(self, trigger_type: str) -> List["Notification"]:
        return self._find_many({"trigger_type": trigger_type.upper()})


# ---------------------------------------------------------------------------
# Enrollment
# ---------------------------------------------------------------------------

class MongoEnrollmentRepository(MongoRepository, EnrollmentRepository):
    kind = "enrollment"
    id_field = "enrollment_id"

    def _serialize(self, entity: "Enrollment") -> dict:
        return {
            "_id": entity.enrollment_id,
            "enrollment_id": entity.enrollment_id,
            "student_id": entity.student.user_id,
            "course_id": entity.course.course_id,
            "enrollment_date": _as_date_str(entity.enrollment_date),
            "status": entity.status,
        }

    def _create(self, doc: dict) -> "Enrollment":
        from src.enrollment import Enrollment

        enrollment = Enrollment.__new__(Enrollment)
        self._refresh(enrollment, doc)
        enrollment._student = None
        enrollment._course = None
        return enrollment

    def _refresh(self, enrollment: "Enrollment", doc: dict, create: bool = False) -> None:
        enrollment._enrollment_id = doc.get("enrollment_id", doc.get("_id"))
        enrollment._enrollment_date = _to_date(
            doc.get("enrollment_date"), date.today()
        )
        enrollment._status = doc.get("status", "ACTIVE")
        if create:
            return

    def _link(self, enrollment: "Enrollment", doc: dict) -> None:
        enrollment._student = self._store.repo("student").find_by_id(
            doc.get("student_id")
        )
        enrollment._course = self._store.repo("course").find_by_id(
            doc.get("course_id")
        )
        # Keep the in-memory aggregate consistent so domain methods such as
        # Course.get_enrolled_students() and Student.get_enrollments() work.
        if enrollment._student is not None and not any(
            e.enrollment_id == enrollment.enrollment_id
            for e in enrollment._student._enrollments
        ):
            enrollment._student._enrollments.append(enrollment)
        if enrollment._course is not None and not any(
            e.enrollment_id == enrollment.enrollment_id
            for e in enrollment._course._enrollments
        ):
            enrollment._course._enrollments.append(enrollment)

    def find_by_student(self, student_id: str) -> List["Enrollment"]:
        return self._find_many({"student_id": student_id})

    def find_by_course(self, course_id: str) -> List["Enrollment"]:
        return self._find_many({"course_id": course_id})

    def find_by_student_and_course(
        self, student_id: str, course_id: str
    ) -> Optional["Enrollment"]:
        return self._find_one(
            {"student_id": student_id, "course_id": course_id}
        )

    def find_by_status(self, status: str) -> List["Enrollment"]:
        return self._find_many({"status": status.upper()})


__all__ = [
    "MongoStore",
    "MongoRepository",
    "MongoStudentRepository",
    "MongoLecturerRepository",
    "MongoCourseRepository",
    "MongoAssignmentRepository",
    "MongoSubmissionRepository",
    "MongoGradeRepository",
    "MongoNotificationRepository",
    "MongoEnrollmentRepository",
]
