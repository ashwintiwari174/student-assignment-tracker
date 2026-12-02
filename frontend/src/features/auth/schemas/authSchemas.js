import { z } from 'zod';

const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Enter a valid email address');

const passwordField = z.string().min(6, 'Password must be at least 6 characters');

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['STUDENT', 'LECTURER']),
});

export const studentRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: emailField,
  password: passwordField,
  student_number: z.string().trim().min(1, 'Student number is required'),
  year_of_study: z.coerce
    .number({ invalid_type_error: 'Year of study is required' })
    .int('Year must be a whole number')
    .min(1, 'Year must be between 1 and 10')
    .max(10, 'Year must be between 1 and 10'),
});

export const lecturerRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: emailField,
  password: passwordField,
  department: z.string().trim().min(2, 'Department is required'),
  employee_number: z.string().trim().min(1, 'Employee number is required'),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: emailField,
});
