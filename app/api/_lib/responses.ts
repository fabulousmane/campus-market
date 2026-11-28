import type { AppError } from "../../../lib/rules/errors";

export function errorResponse(error: AppError, status: number): Response {
  return Response.json({ error }, { status });
}
