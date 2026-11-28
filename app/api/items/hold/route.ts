import { parseHoldInput } from "../../../../lib/api/schemas";
import { holdAcquisitionResult, holdIssue } from "../../../../lib/rules/holds";
import { appError } from "../../../../lib/rules/errors";
import { getAuthenticatedUser } from "../../_lib/session";
import { errorResponse } from "../../_lib/responses";
import { getStore } from "../../_lib/store";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(appError("INVALID_INPUT", "The hold request must contain valid JSON."), 400);
    }

    throw error;
  }

  const parsed = parseHoldInput(body);

  if (!parsed.success) {
    return errorResponse(appError("INVALID_INPUT", "The hold request is not valid."), 400);
  }

  const store = getStore();
  const user = await getAuthenticatedUser(store, request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in before holding an item."), 401);
  }

  const item = await store.getItem(parsed.data.itemId);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  const now = new Date();
  const issue = holdIssue(item, user.id, await store.getHold(item.id), now);

  if (issue) {
    const status = issue.code === "ALREADY_HELD" || issue.code === "ITEM_SOLD" ? 409 : 403;

    return errorResponse(issue, status);
  }

  const hold = await store.acquireHold(item.id, user.id);
  const result = holdAcquisitionResult(item, user.id, hold, new Date());

  if (!result.ok) {
    const status = result.error.code === "ALREADY_HELD" || result.error.code === "ITEM_SOLD"
      ? 409
      : 403;

    return errorResponse(result.error, status);
  }

  return Response.json({ hold: result.hold });
}
