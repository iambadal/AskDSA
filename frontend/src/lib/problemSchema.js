import { z } from "zod";

const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
const companySchema = z.object({
  slug: z.string(),
  name: z.string(),
  frequency: z.number().int(),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
  lastReportedAt: z.string().nullable(),
});
const topicSchema = z.object({
  slug: z.string(),
  name: z.string(),
  isPrimary: z.boolean(),
});

export const topicListSchema = z.array(z.object({
  slug: z.string(),
  name: z.string(),
}));

export const problemListSchema = z.array(z.object({
  slug: z.string(),
  title: z.string(),
  difficulty: difficultySchema,
  summary: z.string().nullable(),
  topics: z.array(z.string()),
  companies: z.array(z.string()),
  frequency: z.number().int(),
}));

export const problemDetailSchema = z.object({
  slug: z.string(),
  title: z.string(),
  difficulty: difficultySchema,
  summary: z.string().nullable(),
  descriptionMd: z.string().nullable(),
  constraintsMd: z.string().nullable(),
  examples: z.unknown().nullable(),
  timeComplexity: z.string().nullable(),
  spaceComplexity: z.string().nullable(),
  hintCount: z.number().int(),
  topics: z.array(topicSchema),
  companies: z.array(companySchema),
  resources: z.array(z.object({
    type: z.string(),
    platform: z.string().nullable(),
    title: z.string(),
    url: z.string().url(),
    language: z.string().nullable(),
    license: z.string().nullable(),
    attribution: z.string().nullable(),
  })),
});

export const problemHintSchema = z.object({
  position: z.number().int(),
  contentMd: z.string(),
});

export const problemSolutionSchema = z.object({
  language: z.string(),
  kind: z.string(),
  code: z.string(),
  explanationMd: z.string().nullable(),
});

export const problemProgressSchema = z.object({
  status: z.enum(["NOT_STARTED", "ATTEMPTED", "SOLVED", "REVISIT"]),
  firstAttemptedAt: z.string().nullable(),
  solvedAt: z.string().nullable(),
  attempts: z.number().int(),
});
