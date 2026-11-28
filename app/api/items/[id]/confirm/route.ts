import { parsePurchaseInput } from "../../../../../lib/api/schemas";
import { appError } from "../../../../../lib/rules/errors";
import { confirmIssue } from "../../../../../lib/rules/item-actions";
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
      return errorResponse(appError("INVALID_INPUT", "The confirmation must contain valid JSON."), 400);
    }

    throw error;
  }

  const parsed = parsePurchaseInput(body);

  if (!parsed.success) {
    return errorResponse(appError("INVALID_INPUT", "Choose a valid purchase payment method."), 400);
  }

  const { id } = await context.params;

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return errorResponse(appError("INVALID_INPUT", "The item ID is not valid."), 400);
  }

  const store = getStore();
  const user = await getAuthenticatedUser(store, request);

  if (!user) {
    return errorResponse(appError("INVALID_LOGIN", "Please sign in to confirm this purchase."), 401);
  }

  const item = await store.getItem(id);

  if (!item) {
    return errorResponse(appError("INVALID_INPUT", "The requested item does not exist."), 404);
  }

  if (item.sold && item.confirmedBuyerId === user.id) {
    return Response.json({
      purchase: {
        status: "completed",
        balanceNaira: await store.getWalletBalance(user.id)
      }
    });
  }

  const activeHold = await store.getHold(id);
  const hold = activeHold ?? await store.getLastHold(id);
  const issue = confirmIssue(item, hold, user.id, new Date());

  if (issue) {
    const status = issue.code === "NOT_HOLDER" ? 403 : 409;

    return errorResponse(issue, status);
  }

  if (parsed.data.paymentMethod === "online") {
    return Response.json({ purchase: { status: "online_unavailable" } });
  }

  const result = await store.completePurchase(id, user.id);

  if (result.status === "insufficient_funds") {
    return Response.json({
      purchase: {
        status: result.status,
        balanceNaira: result.balanceNaira,
        priceNaira: result.priceNaira
      }
    });
  }

  if (result.status === "not_available") {
    const currentItem = await store.getItem(id);
    const currentHold = await store.getHold(id);
    const racedIssue = currentItem
      ? confirmIssue(currentItem, currentHold, user.id, new Date())
      : appError("INVALID_INPUT", "The requested item does not exist.");

    return errorResponse(
      racedIssue ?? appError("HOLD_EXPIRED", "The hold has expired."),
      racedIssue?.code === "NOT_HOLDER" ? 403 : 409
    );
  }

  return Response.json({
    purchase: {
      status: result.status,
      balanceNaira: result.balanceNaira
    }
  });
}
