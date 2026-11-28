import { projectItem } from "../../../../lib/rules/browse";
import { appError } from "../../../../lib/rules/errors";
import { getAuthenticatedUser } from "../../_lib/session";
import { errorResponse } from "../../_lib/responses";
import { getStore } from "../../_lib/store";

interface ItemRouteContext {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: ItemRouteContext): Promise<Response> {
  const { id } = await context.params;

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return errorResponse(appError("INVALID_INPUT", "The item ID is not valid."), 400);
  }

  const store = getStore();
  const [item, hold, user] = await Promise.all([
    store.getItem(id),
    store.getHold(id),
    getAuthenticatedUser(store, request)
  ]);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  return Response.json({
    item: projectItem({ ...item, ...hold }, { viewerId: user?.id, now: new Date() })
  });
}
