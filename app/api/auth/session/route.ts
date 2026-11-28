import { toPublicUser } from "../../../../lib/rules/auth";
import { appError } from "../../../../lib/rules/errors";
import { getStore } from "../../_lib/store";
import { errorResponse } from "../../_lib/responses";

const SESSION_COOKIE = "campus-market-session";

function sessionIdFromRequest(request: Request): string | null {
  const cookie = request.headers.get("cookie");

  if (!cookie) {
    return null;
  }

  const value = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);

  return value && /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

export async function GET(request: Request): Promise<Response> {
  const sessionId = sessionIdFromRequest(request);

  if (!sessionId) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to continue."), 401);
  }

  const user = await getStore().getUserForSession(sessionId);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to continue."), 401);
  }

  return Response.json({ user: toPublicUser(user) });
}
