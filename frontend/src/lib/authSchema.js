import { z } from "zod";

const commonPasswords = new Set([
  "1234567890", "password123", "qwerty1234", "letmein1234",
  "welcome1234", "admin123456", "abc1234567", "iloveyou123",
]);

export const registrationPasswordSchema = z.string().min(10, "Use at least 10 characters.")
  .max(128, "Use no more than 128 characters.")
  .refine((password) => !commonPasswords.has(password.trim().toLowerCase()), "Choose a password that is not commonly used.");

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  role: z.enum(["STUDENT", "ADMIN"]),
  emailVerified: z.literal(true),
});

export const authSessionSchema = z.object({
  user: authUserSchema.nullable(),
});

export const authMessageSchema = z.object({
  message: z.string(),
});

export const progressSummarySchema = z.object({
  attempted: z.number().int(),
  solved: z.number().int(),
  revisit: z.number().int(),
  streakDays: z.number().int(),
});

