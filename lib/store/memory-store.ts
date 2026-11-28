import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, Store } from "./store";

export class InMemoryStore implements Store {
  async listItems(): Promise<readonly Item[]> {
    return structuredClone(seedItems);
  }

  async listUsers(): Promise<readonly DemoUser[]> {
    return structuredClone(seedUsers);
  }
}
