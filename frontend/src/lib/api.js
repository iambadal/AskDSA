export class ApiError extends Error {
  constructor(message, { status, code, fields } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function fetchApi(path, schema, { signal, method = "GET", body } = {}) {
  const options = { signal, method, credentials: "include" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(
    `${import.meta.env.VITE_API_URL ?? "http://localhost:4000"}${path}`,
    options,
  );

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("The server returned an invalid response.", { status: response.status, code: "INVALID_RESPONSE" });
  }

  if (!response.ok) {
    throw new ApiError(payload?.error?.message ?? "The request failed.", {
      status: response.status,
      code: payload?.error?.code ?? "REQUEST_FAILED",
      fields: payload?.error?.fields,
    });
  }

  return schema.parse(payload);
}
