export const ENDPOINTS = {
  health: '/health',

  login: '/api/users/login',
  students: '/api/users/students',
  student: (studentId) => `/api/users/students/${studentId}`,
  lecturers: '/api/users/lecturers',
  lecturer: (lecturerId) => `/api/users/lecturers/${lecturerId}`,

  courses: '/api/courses',
  course: (courseId) => `/api/courses/${courseId}`,
  deactivateCourse: (courseId) => `/api/courses/${courseId}/deactivate`,

  enrollments: '/api/enrollments',
  enrollmentsByStudent: (studentId) => `/api/enrollments/student/${studentId}`,
  enrollmentsByCourse: (courseId) => `/api/enrollments/course/${courseId}`,
  dropEnrollment: (enrollmentId) => `/api/enrollments/${enrollmentId}/drop`,

  assignments: '/api/assignments',
  assignment: (assignmentId) => `/api/assignments/${assignmentId}`,
  assignmentsByCourse: (courseId) => `/api/assignments/course/${courseId}`,
  assignmentsByLecturer: (lecturerId) => `/api/assignments/lecturer/${lecturerId}`,
  overdueAssignments: '/api/assignments/overdue',
  publishAssignment: (assignmentId) => `/api/assignments/${assignmentId}/publish`,
  closeAssignment: (assignmentId) => `/api/assignments/${assignmentId}/close`,

  submissions: '/api/submissions',
  submission: (submissionId) => `/api/submissions/${submissionId}`,
  submissionsByAssignment: (assignmentId) => `/api/submissions/assignment/${assignmentId}`,
  submissionsByStudent: (studentId) => `/api/submissions/student/${studentId}`,
  gradeSubmission: (submissionId) => `/api/submissions/${submissionId}/grade`,
};
