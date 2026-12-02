"""
api/routes/enrollments.py — Enrollment API Routes
Student Assignment Tracker

Endpoints:
    POST /api/enrollments                          Enroll a student in a course
    GET  /api/enrollments/student/{student_id}     List a student's enrollments
    GET  /api/enrollments/course/{course_id}       List a course's enrollments
    POST /api/enrollments/{enrollment_id}/drop     Drop an active enrollment
"""

from fastapi import APIRouter, HTTPException, status, Depends
from typing import List

from api.schemas import (
    EnrollmentCreateRequest, EnrollmentResponse, ErrorResponse,
)
from api.dependencies import get_factory
from services.enrollment_service import EnrollmentService
from services.base import (
    NotFoundError, ValidationError, ConflictError,
)
from repositories.factory import RepositoryFactory

router = APIRouter(prefix="/api/enrollments", tags=["Enrollments"])


def _enrollment_service(
    factory: RepositoryFactory = Depends(get_factory),
) -> EnrollmentService:
    return EnrollmentService(factory)


@router.post(
    "",
    response_model=EnrollmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Enroll a student in a course",
    responses={
        404: {"model": ErrorResponse, "description": "Student or course not found"},
        409: {"model": ErrorResponse, "description": "Already enrolled or course inactive"},
    },
)
def create_enrollment(
    body: EnrollmentCreateRequest,
    svc: EnrollmentService = Depends(_enrollment_service),
):
    try:
        enrollment = svc.enroll(body.student_id, body.course_id, body.enrollment_id)
        return EnrollmentResponse.from_domain(enrollment)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
    except ConflictError as e:
        raise HTTPException(status_code=409, detail=e.message)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=e.message)


@router.get(
    "/student/{student_id}",
    response_model=List[EnrollmentResponse],
    summary="List a student's enrollments",
    responses={404: {"model": ErrorResponse}},
)
def list_for_student(
    student_id: str,
    svc: EnrollmentService = Depends(_enrollment_service),
):
    try:
        return [
            EnrollmentResponse.from_domain(e)
            for e in svc.list_for_student(student_id)
        ]
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.get(
    "/course/{course_id}",
    response_model=List[EnrollmentResponse],
    summary="List a course's enrollments",
    responses={404: {"model": ErrorResponse}},
)
def list_for_course(
    course_id: str,
    svc: EnrollmentService = Depends(_enrollment_service),
):
    try:
        return [
            EnrollmentResponse.from_domain(e)
            for e in svc.list_for_course(course_id)
        ]
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.post(
    "/{enrollment_id}/drop",
    response_model=EnrollmentResponse,
    summary="Drop an active enrollment",
    responses={
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse, "description": "Enrollment is not ACTIVE"},
    },
)
def drop_enrollment(
    enrollment_id: str,
    svc: EnrollmentService = Depends(_enrollment_service),
):
    try:
        return EnrollmentResponse.from_domain(svc.drop(enrollment_id))
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
    except ConflictError as e:
        raise HTTPException(status_code=409, detail=e.message)
