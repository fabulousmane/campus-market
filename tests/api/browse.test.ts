import { describe, expect, it } from "vitest";
import { GET } from "../../app/api/items/route";
import { InMemoryStore } from "../../lib/store/memory-store";

describe("GET /api/items", () => {
  it("returns all 12 seeded items with display fields and a derived status, without contacts", async () => {
    const response = await GET(new Request("http://localhost/api/items"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(12);
    for (const item of body.items) {
      expect(item.title).toEqual(expect.any(String));
      expect(item.priceNaira).toEqual(expect.any(Number));
      expect(item.sellerName).toEqual(expect.any(String));
      expect(["Listed", "Held", "Sold"]).toContain(item.status);
      expect(item).not.toHaveProperty("sellerContact");
      expect(item).not.toHaveProperty("phone");
    }

    const storedItems = await new InMemoryStore().listItems();
    expect(storedItems).toHaveLength(12);
    expect(storedItems.every((item) => !("status" in item))).toBe(true);
    expect(storedItems.some((item) => (item as { status?: string }).status === "Held")).toBe(false);
  });
});
