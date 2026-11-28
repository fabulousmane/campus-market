import { expect, it } from "vitest";
import type { Store } from "../../lib/store/store";

export function defineStoreContract(createStore: () => Store) {
  const sessionIds: string[] = [];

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

  it("finds users and resolves their server-side sessions", async () => {
    const store = createStore();
    const user = (await store.listUsers())[0];
    const sessionId = crypto.randomUUID();
    sessionIds.push(sessionId);

    expect(await store.findUserByPhone(user.phone)).toEqual(user);
    await store.createSession(sessionId, user.id, 60);
    expect(await store.getUserForSession(sessionId)).toEqual(user);
  });

  return sessionIds;
}
