export function requireAdmin(request, response, next) {
  if (request.user?.role !== "ADMIN") {
    response.status(403).json({
      error: { code: "ADMIN_REQUIRED", message: "Administrator access is required." },
    });
    return;
  }

  next();
}
