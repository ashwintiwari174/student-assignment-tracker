"""
api/routes/courses.py — Course API Routes
Student Assignment Tracker

Endpoints:
    POST /api/courses                     Create a course
    GET  /api/courses                     List courses
    GET  /api/courses/{course_id}         Get a course by ID
    POST /api/courses/{course_id}/deactivate  Mark a course inactive
"""

from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List

from api.schemas import CourseCreateRequest, CourseResponse, ErrorResponse
from api.dependencies import get_factory
from services.course_service import CourseService
from services.base import NotFoundError, ValidationError, ConflictError
from repositories.factory import RepositoryFactory

router = APIRouter(prefix="/api/courses", tags=["Courses"])


def _course_service(factory: RepositoryFactory = Depends(get_factory)) -> CourseService:
    return CourseService(factory)


@router.post(
    "",
    response_model=CourseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a course",
    responses={
        409: {"model": ErrorResponse, "description": "Course ID or code already exists"},
        422: {"model": ErrorResponse, "description": "Validation error"},
    },
)
def create_course(
    body: CourseCreateRequest,
    svc: CourseService = Depends(_course_service),
):
    """Create a new course. Course IDs and codes must be unique."""
    try:
        course = svc.create_course(
            body.course_id, body.course_name, body.course_code, body.credit_hours
        )
        return CourseResponse.from_domain(course)
    except ConflictError as e:
        raise HTTPException(status_code=409, detail=e.message)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=e.message)


@router.get(
    "",
    response_model=List[CourseResponse],
    summary="List courses",
)
def list_courses(
    active_only: bool = Query(False, description="Only return active courses"),
    svc: CourseService = Depends(_course_service),
):
    """Return every course, optionally filtering to active ones."""
    return [CourseResponse.from_domain(c) for c in svc.list_courses(active_only)]


@router.get(
    "/{course_id}",
    response_model=CourseResponse,
    summary="Get a course by ID",
    responses={404: {"model": ErrorResponse}},
)
def get_course(course_id: str, svc: CourseService = Depends(_course_service)):
    try:
        return CourseResponse.from_domain(svc.get_course(course_id))
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.post(
    "/{course_id}/deactivate",
    response_model=CourseResponse,
    summary="Deactivate a course",
    responses={404: {"model": ErrorResponse}},
)
def deactivate_course(course_id: str, svc: CourseService = Depends(_course_service)):
    try:
        return CourseResponse.from_domain(svc.deactivate_course(course_id))
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
