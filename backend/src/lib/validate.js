import { HttpError } from "./errors.js";

export function parseQuery(schema, query, message = "Invalid query parameters.") {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", message, parsed.error.flatten().fieldErrors);
  }
  return parsed.data;
}

export function parseBody(schema, body, message = "Invalid request body.") {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", message, parsed.error.flatten().fieldErrors);
  }
  return parsed.data;
}
