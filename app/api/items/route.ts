import { browseItems } from "../../../lib/rules/browse";
import { getStore } from "../_lib/store";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const items = await getStore().listItems();

  return Response.json({ items: browseItems(items) });
}
