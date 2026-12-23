import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pino from "pino";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";
import { progressRouter } from "./routes/progress.js";
import { companiesRouter } from "./routes/companies.js";
import { topicsRouter } from "./routes/topics.js";
import { problemsRouter } from "./routes/problems.js";
import { sendError } from "./lib/errors.js";

export function createApp() {
  const app = express();
  const logger = pino({
    level: env.NODE_ENV === "test" ? "silent" : "info",
    redact: ["req.headers.cookie", "req.headers.authorization", "req.body.password", "req.body.token"],
  });
  if (env.TRUST_PROXY) app.set("trust proxy", 1);
  app.use(helmet());
  app.use(pinoHttp({
    logger,
    genReqId: randomUUID,
    serializers: {
      req: (request) => ({ id: request.id, method: request.method }),
      res: (response) => ({ statusCode: response.statusCode }),
    },
  }));
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use((request, response, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)
      && request.get("origin") !== env.WEB_ORIGIN) {
      response.status(403).json({ error: { code: "BAD_ORIGIN", message: "Request origin is not allowed." } });
      return;
    }
    next();
  });
  app.use(rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." } },
  }));
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1/me", progressRouter);
  app.use("/api/v1/companies", companiesRouter);
  app.use("/api/v1/topics", topicsRouter);
  app.use("/api/v1/problems", problemsRouter);
  app.get("/health", (_request, response) => response.json({ status: "ok" }));
  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    sendError(response, error);
  });
  return app;
}

export const app = createApp();
