import { z } from "zod";

export const createdProblemSchema = z.object({
  problem: z.object({
    slug: z.string(),
    title: z.string(),
    status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]),
  }),
});
