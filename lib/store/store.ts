export interface Item {
  id: string;
  title: string;
  priceNaira: number;
  sellerId: string;
  sellerName: string;
  sellerContact: string;
  sold: boolean;
}

export interface DemoUser {
  id: string;
  name: string;
  phone: string;
}

export interface ItemHold {
  holderId: string;
  expiresAt: string;
}

export interface Store {
  listItems(): Promise<readonly Item[]>;
  listUsers(): Promise<readonly DemoUser[]>;
  getItem(itemId: string): Promise<Item | null>;
  getHold(itemId: string): Promise<ItemHold | null>;
  acquireHold(itemId: string, holderId: string): Promise<ItemHold | null>;
  findUserByPhone(phone: string): Promise<DemoUser | null>;
  createSession(sessionId: string, userId: string, ttlSeconds: number): Promise<void>;
  getUserForSession(sessionId: string): Promise<DemoUser | null>;
}
