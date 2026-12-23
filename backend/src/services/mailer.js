import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter;

export function isSmtpConfigured() {
  const hasUser = Boolean(env.SMTP_USER);
  const hasPassword = Boolean(env.SMTP_PASSWORD);
  return Boolean(
    env.SMTP_HOST
    && (env.SMTP_FROM || env.SMTP_USER)
    && hasUser === hasPassword,
  );
}

export async function sendVerificationEmail(email, token) {
  if (env.NODE_ENV === "test" || !isSmtpConfigured()) {
    if (env.NODE_ENV !== "production") {
      const verificationUrl = new URL("/verify-email", env.WEB_ORIGIN);
      verificationUrl.hash = new URLSearchParams({ token }).toString();
      console.info(`Development email verification link: ${verificationUrl.toString()}`);
      return;
    }
    throw new Error("SMTP verification email settings are incomplete.");
  }

  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER && env.SMTP_PASSWORD
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } }
      : {}),
  });

  const verificationUrl = new URL("/verify-email", env.WEB_ORIGIN);
  verificationUrl.hash = new URLSearchParams({ token }).toString();

  await transporter.sendMail({
    from: env.SMTP_FROM || env.SMTP_USER,
    to: email,
    subject: "Verify your AskDSA email",
    text: `Verify your email address: ${verificationUrl.toString()}`,
    html: `<p>Verify your AskDSA email address:</p><p><a href="${verificationUrl.toString()}">Verify email</a></p>`,
  });
}

export async function verifySmtpConnection() {
  if (!isSmtpConfigured()) {
    throw new Error("SMTP is not configured");
  }

  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
  });

  return await transporter.verify();
}
