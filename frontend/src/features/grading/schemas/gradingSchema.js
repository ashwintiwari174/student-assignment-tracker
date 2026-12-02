import { z } from 'zod';

export function createGradingSchema(totalMarks) {
  const max = Number(totalMarks) > 0 ? Number(totalMarks) : 100;
  return z.object({
    score: z.coerce
      .number({ invalid_type_error: 'Score is required' })
      .min(0, 'Score cannot be negative')
      .max(max, `Score cannot exceed ${max} marks`),
    feedback: z.string().trim().min(3, 'Please add a short feedback comment'),
  });
}
