import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import express from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { z } from "zod";
import { pool } from "../db/pool.js";
import {
  getSessionToken,
  hashToken,
  sessionCookieName,
} from "../middleware/requireVerifiedUser.js";
import { sendVerificationEmail } from "../services/mailer.js";
import { isCommonPassword } from "../lib/commonPasswords.js";

const router = express.Router();
const emailRateLimit = (limit, windowMs) => rateLimit({
  windowMs,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (request) => `${ipKeyGenerator(request.ip)}:${String(request.body?.email ?? "").trim().toLowerCase()}`,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." } },
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." } },
});
const scryptAsync = promisify(scrypt);
const sessionLifetimeSeconds = 30 * 24 * 60 * 60;
const verificationLifetimeHours = 24;
const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
}).refine(({ password }) => !isCommonPassword(password), {
  path: ["password"],
  message: "Choose a password that is not commonly used.",
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});
const verifySchema = z.object({ token: z.string().min(32).max(128) });
const resendSchema = z.object({ email: z.string().trim().email().max(254) });

function isSecureCookie() {
  return process.env.NODE_ENV === "production";
}

function setSessionCookie(response, token) {
  response.cookie(sessionCookieName, token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetimeSeconds * 1000,
  });
}

function clearSessionCookie(response) {
  response.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

async function verifyPassword(password, passwordHash) {
  const [algorithm, saltValue, hashValue] = passwordHash?.split("$") ?? [];
  if (algorithm !== "scrypt" || !saltValue || !hashValue) return false;

  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(hashValue, "base64url");
  if (expected.length !== 64) return false;

  const actual = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(expected, actual);
}

function createOpaqueToken() {
  return randomBytes(32).toString("base64url");
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: true,
  };
}

async function sendVerificationOrRespond(email, token, response) {
  try {
    await sendVerificationEmail(email, token);
    return true;
  } catch {
    console.error("Verification email delivery failed.");
    response.status(503).json({
      error: {
        code: "EMAIL_DELIVERY_FAILED",
        message: "We could not send the verification email. Please try again.",
      },
    });
    return false;
  }
}

router.post("/register", registerLimiter, async (request, response, next) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Enter a name and valid email; use a password of 10 to 128 characters that is not commonly used." },
    });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const verificationToken = createOpaqueToken();
  const client = await pool.connect();

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await client.query("BEGIN");
    const { rows } = await client.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email`,
      [email, passwordHash],
    );

    if (rows.length === 0) {
      await client.query("ROLLBACK");
      response.status(409).json({
        error: { code: "ACCOUNT_EXISTS", message: "An account with this email already exists." },
      });
      return;
    }

    const user = rows[0];
    await client.query(
      "INSERT INTO profiles (user_id, name) VALUES ($1, $2)",
      [user.id, parsed.data.name],
    );
    await client.query(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + ($3 * interval '1 hour'))`,
      [user.id, createHash("sha256").update(verificationToken).digest("hex"), verificationLifetimeHours],
    );
    await client.query("COMMIT");

    if (!await sendVerificationOrRespond(email, verificationToken, response)) return;
    response.status(201).json({
      message: "Check your email for a verification link before signing in.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

router.post("/verify-email", async (request, response, next) => {
  const parsed = verifySchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "The verification link is invalid or expired." },
    });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    const { rows } = await client.query(
      `SELECT t.user_id, t.used_at, t.expires_at > now() AS is_valid,
              u.email_verified IS NOT NULL AS is_verified
       FROM email_verification_tokens t
       JOIN users u ON u.id = t.user_id
       WHERE t.token_hash = $1
       FOR UPDATE OF t`,
      [tokenHash],
    );

    if (!rows.length || (!rows[0].is_verified && (rows[0].used_at || !rows[0].is_valid))) {
      await client.query("ROLLBACK");
      response.status(400).json({
        error: { code: "INVALID_VERIFICATION_TOKEN", message: "The verification link is invalid or expired." },
      });
      return;
    }

    if (!rows[0].is_verified) {
      await client.query(
        "UPDATE users SET email_verified = now(), updated_at = now() WHERE id = $1",
        [rows[0].user_id],
      );
      await client.query(
        "UPDATE email_verification_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL",
        [rows[0].user_id],
      );
    }
    await client.query("COMMIT");
    response.json({ message: "Email verified. You can now sign in." });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

router.post("/verification-email", emailRateLimit(3, 60 * 60_000), async (request, response, next) => {
  const parsed = resendSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Enter a valid email address." },
    });
    return;
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const { rows } = await pool.query(
      "SELECT id, email_verified FROM users WHERE email = $1",
      [email],
    );

    if (rows.length && !rows[0].email_verified) {
      const token = createOpaqueToken();
      await pool.query(
        `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + ($3 * interval '1 hour'))`,
        [rows[0].id, createHash("sha256").update(token).digest("hex"), verificationLifetimeHours],
      );
      if (!await sendVerificationOrRespond(email, token, response)) return;
    }

    response.status(202).json({
      message: "If the account needs verification, a new link will arrive shortly.",
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", emailRateLimit(5, 15 * 60_000), async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Enter a valid email and password." },
    });
    return;
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.role, u.password_hash, u.email_verified, p.name
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.email = $1`,
      [email],
    );
    const user = rows[0];

    if (!user || !user.password_hash || !await verifyPassword(parsed.data.password, user.password_hash)) {
      response.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." },
      });
      return;
    }

    if (!user.email_verified) {
      response.status(403).json({
        error: { code: "EMAIL_NOT_VERIFIED", message: "Verify your email before signing in." },
      });
      return;
    }

    const token = createOpaqueToken();
    await pool.query(
      `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + ($3 * interval '1 second'))`,
      [user.id, hashToken(token), sessionLifetimeSeconds],
    );
    setSessionCookie(response, token);
    response.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get("/session", async (request, response, next) => {
  const token = getSessionToken(request);
  if (!token) {
    response.json({ user: null });
    return;
  }

  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.role, p.name
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE s.token_hash = $1 AND s.expires_at > now() AND u.email_verified IS NOT NULL`,
      [hashToken(token)],
    );
    if (!rows.length) {
      clearSessionCookie(response);
      response.json({ user: null });
      return;
    }

    await pool.query(
      "UPDATE auth_sessions SET last_used_at = now() WHERE token_hash = $1",
      [hashToken(token)],
    );
    response.json({ user: publicUser(rows[0]) });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (request, response, next) => {
  const token = getSessionToken(request);
  try {
    if (token) {
      await pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [hashToken(token)]);
    }
    clearSessionCookie(response);
    response.json({ message: "Signed out." });
  } catch (error) {
    next(error);
  }
});

export { router as authRouter };
