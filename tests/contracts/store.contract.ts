import { expect, it } from "vitest";
import type { Store } from "../../lib/store/store";

export function defineStoreContract(createStore: () => Store) {
  it("provides the 12 seeded items", async () => {
    const items = await createStore().listItems();

    expect(items).toHaveLength(12);
    expect(items.every((item) => item.id && item.title && item.sellerName)).toBe(true);
  });

  it("provides the 8 invented demo users", async () => {
    const users = await createStore().listUsers();

    expect(users).toHaveLength(8);
    expect(users.every((user) => user.id && user.name && user.phone)).toBe(true);
  });
}
