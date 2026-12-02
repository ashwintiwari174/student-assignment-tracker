import { z } from 'zod';

const urlPattern = /^https?:\/\/[^\s]+$/i;

export const submissionSchema = z.object({
  file_url: z
    .string()
    .trim()
    .min(1, 'A submission URL is required')
    .refine(
      (value) => urlPattern.test(value),
      'Enter a valid URL starting with http:// or https://',
    ),
});
