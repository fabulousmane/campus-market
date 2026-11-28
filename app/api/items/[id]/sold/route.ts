import { parseEmptyInput } from "../../../../../lib/api/schemas";
import { projectItem } from "../../../../../lib/rules/browse";
import { appError } from "../../../../../lib/rules/errors";
import { markSoldIssue } from "../../../../../lib/rules/item-actions";
import { errorResponse } from "../../../_lib/responses";
import { getAuthenticatedUser } from "../../../_lib/session";
import { getStore } from "../../../_lib/store";

interface ItemRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: ItemRouteContext): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(appError("INVALID_INPUT", "The Sold request must contain valid JSON."), 400);
    }

    throw error;
  }

  if (!parseEmptyInput(body).success) {
    return errorResponse(appError("INVALID_INPUT", "The Sold request is not valid."), 400);
  }

  const { id } = await context.params;

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return errorResponse(appError("INVALID_INPUT", "The item ID is not valid."), 400);
  }

  const store = getStore();
  const user = await getAuthenticatedUser(store, request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to mark this item sold."), 401);
  }

  const item = await store.getItem(id);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  const issue = markSoldIssue(item, user.id);

  if (issue) {
    return errorResponse(issue, 403);
  }

  const sold = await store.markItemSold(id);

  if (!sold) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  const hold = await store.getHold(id);

  return Response.json({
    item: projectItem({ ...sold, ...hold }, { viewerId: user.id, now: new Date() })
  });
}
