import { browseItems } from "../../../lib/rules/browse";
import { getAuthenticatedUser } from "../_lib/session";
import { getStore } from "../_lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const store = getStore();
  const [items, user] = await Promise.all([
    store.listItems(),
    getAuthenticatedUser(store, request)
  ]);
  const holds = await Promise.all(items.map((item) => store.getHold(item.id)));
  const holdMap = new Map(
    items.flatMap((item, index) => {
      const currentHold = holds[index];

      return currentHold ? [[item.id, currentHold] as const] : [];
    })
  );

  return Response.json({ items: browseItems(items, new Date(), holdMap, user?.id) });
}
