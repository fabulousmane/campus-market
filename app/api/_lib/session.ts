import type { DemoUser, Store } from "../../../lib/store/store";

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

export async function getAuthenticatedUser(
  store: Store,
  request: Request
): Promise<DemoUser | null> {
  const sessionId = sessionIdFromRequest(request);

  return sessionId ? store.getUserForSession(sessionId) : null;
}
