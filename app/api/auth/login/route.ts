import { randomUUID } from "node:crypto";
import { parseLoginInput } from "../../../../lib/api/schemas";
import { authenticateDemoUser, SESSION_TTL_SECONDS, toPublicUser } from "../../../../lib/rules/auth";
import { appError } from "../../../../lib/rules/errors";
import { getStore } from "../../_lib/store";
import { errorResponse } from "../../_lib/responses";

const SESSION_COOKIE = "campus-market-session";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(appError("INVALID_INPUT", "The sign-in request must contain valid JSON."), 400);
    }

    throw error;
  }

  const parsed = parseLoginInput(body);

  if (!parsed.success) {
    return errorResponse(appError("INVALID_INPUT", "The sign-in request is not valid."), 400);
  }

  const store = getStore();
  const user = await store.findUserByPhone(parsed.data.phone);
  const result = authenticateDemoUser(user, parsed.data.password);

  if (!result.ok) {
    return errorResponse(result.error, 401);
  }

  const sessionId = randomUUID();
  await store.createSession(sessionId, result.user.id, SESSION_TTL_SECONDS);

  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const response = Response.json({ user: toPublicUser(result.user) });

  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${sessionId}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure}`
  );

  return response;
}
