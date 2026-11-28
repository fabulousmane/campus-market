import { toPublicUser } from "../../../../lib/rules/auth";
import { appError } from "../../../../lib/rules/errors";
import { getAuthenticatedUser } from "../../_lib/session";
import { getStore } from "../../_lib/store";
import { errorResponse } from "../../_lib/responses";

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(getStore(), request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to continue."), 401);
  }

  return Response.json({ user: toPublicUser(user) });
}
