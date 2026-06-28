import { z } from 'zod';

export const ConventionExtractionSchema = z.object({
  candidates: z.array(
    z.object({
      category: z.string().min(1),
      rule: z.string().min(1),
      evidence_path: z.string().min(1),
      evidence_start_line: z.number().int().positive(),
      evidence_end_line: z.number().int().positive().nullish(),
      evidence_snippet: z.string().min(1),
      confidence: z.number().min(0).max(1),
    }),
  ),
});

export type ConventionExtraction = z.infer<typeof ConventionExtractionSchema>;
