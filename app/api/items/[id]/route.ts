import { parseEmptyInput, parseItemEditInput } from "../../../../lib/api/schemas";
import { projectItem } from "../../../../lib/rules/browse";
import { appError } from "../../../../lib/rules/errors";
import { editItemIssue, removeItemIssue } from "../../../../lib/rules/item-actions";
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

export async function PATCH(request: Request, context: ItemRouteContext): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(appError("INVALID_INPUT", "The item update must contain valid JSON."), 400);
    }

    throw error;
  }

  const parsed = parseItemEditInput(body);

  if (!parsed.success) {
    return errorResponse(appError("INVALID_INPUT", "The item title or price is not valid."), 400);
  }

  const { id } = await context.params;

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return errorResponse(appError("INVALID_INPUT", "The item ID is not valid."), 400);
  }

  const store = getStore();
  const user = await getAuthenticatedUser(store, request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to edit this item."), 401);
  }

  const item = await store.getItem(id);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  const issue = editItemIssue(item, user.id);

  if (issue) {
    return errorResponse(issue, issue.code === "NOT_SELLER" ? 403 : 409);
  }

  const updated = await store.updateItem(id, parsed.data);

  if (!updated) {
    const currentItem = await store.getItem(id);
    const error = currentItem?.sold
      ? appError("ITEM_SOLD", "A sold item cannot be edited.")
      : appError("INVALID_INPUT", "The requested item does not exist.");

    return errorResponse(error, currentItem?.sold ? 409 : 404);
  }

  const hold = await store.getHold(id);

  return Response.json({
    item: projectItem({ ...updated, ...hold }, { viewerId: user.id, now: new Date() })
  });
}

export async function DELETE(request: Request, context: ItemRouteContext): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(appError("INVALID_INPUT", "The item removal must contain valid JSON."), 400);
    }

    throw error;
  }

  if (!parseEmptyInput(body).success) {
    return errorResponse(appError("INVALID_INPUT", "The item removal request is not valid."), 400);
  }

  const { id } = await context.params;

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return errorResponse(appError("INVALID_INPUT", "The item ID is not valid."), 400);
  }

  const store = getStore();
  const user = await getAuthenticatedUser(store, request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to remove this item."), 401);
  }

  const item = await store.getItem(id);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  const issue = removeItemIssue(item, user.id);

  if (issue) {
    return errorResponse(issue, issue.code === "NOT_SELLER" ? 403 : 409);
  }

  const removed = await store.removeItem(id);

  if (!removed) {
    const currentItem = await store.getItem(id);
    const error = currentItem?.sold
      ? appError("ITEM_SOLD", "A sold item cannot be removed.")
      : appError("INVALID_INPUT", "The requested item does not exist.");

    return errorResponse(error, currentItem?.sold ? 409 : 404);
  }

  return Response.json({ removed: true });
}
