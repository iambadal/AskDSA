import { createHash } from "node:crypto";
import { pool } from "../db/pool.js";

export const sessionCookieName = "askdsa_session";

export function getSessionToken(request) {
  const cookieHeader = request.headers.cookie ?? "";
  const cookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookieName}=`));
  return cookie?.slice(sessionCookieName.length + 1) || null;
}

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requireVerifiedUser(request, response, next) {
  const token = getSessionToken(request);
  if (!token) {
    response.status(401).json({
      error: { code: "AUTHENTICATION_REQUIRED", message: "Sign in to track your progress." },
    });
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

    if (rows.length === 0) {
      response.status(401).json({
        error: { code: "AUTHENTICATION_REQUIRED", message: "Sign in to track your progress." },
      });
      return;
    }

    request.user = rows[0];
    await pool.query(
      "UPDATE auth_sessions SET last_used_at = now() WHERE token_hash = $1",
      [hashToken(token)],
    );
    next();
  } catch (error) {
    next(error);
  }
}
