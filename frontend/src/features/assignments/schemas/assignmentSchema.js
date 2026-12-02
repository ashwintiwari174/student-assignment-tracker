import { z } from 'zod';

export function todayInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export const createAssignmentSchema = z.object({
  course_id: z.string().trim().min(1, 'Please select a course'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  due_date: z
    .string()
    .min(1, 'Due date is required')
    .refine((value) => value >= todayInputValue(), 'Due date must be today or in the future'),
  total_marks: z.coerce
    .number({ invalid_type_error: 'Total marks are required' })
    .int('Total marks must be a whole number')
    .min(1, 'Total marks must be greater than zero'),
});

export const editAssignmentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters'),
  due_date: z.string().min(1, 'Due date is required'),
});
