import { z } from "zod";

const companyTypeSchema = z.enum(["PRODUCT", "SERVICE", "FINTECH", "STARTUP"]);

const companyStatsSchema = z.object({
  slug: z.string(),
  name: z.string(),
  type: companyTypeSchema,
  logoUrl: z.string().nullable(),
  problemCount: z.number().int(),
  easyCount: z.number().int(),
  mediumCount: z.number().int(),
  hardCount: z.number().int(),
  dataAsOf: z.string().nullable(),
});

export const companyListSchema = z.array(companyStatsSchema);

export const companyDetailSchema = companyStatsSchema.extend({
  description: z.string().nullable(),
});
