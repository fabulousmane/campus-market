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

export interface Store {
  listItems(): Promise<readonly Item[]>;
  listUsers(): Promise<readonly DemoUser[]>;
  findUserByPhone(phone: string): Promise<DemoUser | null>;
  createSession(sessionId: string, userId: string, ttlSeconds: number): Promise<void>;
  getUserForSession(sessionId: string): Promise<DemoUser | null>;
}
