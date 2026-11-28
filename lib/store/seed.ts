import type { DemoUser, Item } from "./store";

export const seedUsers: readonly DemoUser[] = [
  { id: "user-1", name: "Ada Okafor", phone: "000-000-0001" },
  { id: "user-2", name: "Tunde Bello", phone: "000-000-0002" },
  { id: "user-3", name: "Zara Yusuf", phone: "000-000-0003" },
  { id: "user-4", name: "Chidi Nwosu", phone: "000-000-0004" },
  { id: "user-5", name: "Mina James", phone: "000-000-0005" },
  { id: "user-6", name: "Femi Adebayo", phone: "000-000-0006" },
  { id: "user-7", name: "Lola Eze", phone: "000-000-0007" },
  { id: "user-8", name: "Sani Ibrahim", phone: "000-000-0008" }
];

export const seedItems: readonly Item[] = [
  { id: "item-1", title: "Calculus textbook", priceNaira: 4500, sellerId: "user-1", sellerName: "Ada Okafor", sellerContact: "000-000-0001", sold: false },
  { id: "item-2", title: "Desk lamp", priceNaira: 6000, sellerId: "user-2", sellerName: "Tunde Bello", sellerContact: "000-000-0002", sold: false },
  { id: "item-3", title: "Scientific calculator", priceNaira: 8500, sellerId: "user-3", sellerName: "Zara Yusuf", sellerContact: "000-000-0003", sold: false },
  { id: "item-4", title: "Canvas backpack", priceNaira: 12000, sellerId: "user-4", sellerName: "Chidi Nwosu", sellerContact: "000-000-0004", sold: false },
  { id: "item-5", title: "Wireless mouse", priceNaira: 5000, sellerId: "user-5", sellerName: "Mina James", sellerContact: "000-000-0005", sold: false },
  { id: "item-6", title: "Chemistry lab coat", priceNaira: 7500, sellerId: "user-6", sellerName: "Femi Adebayo", sellerContact: "000-000-0006", sold: false },
  { id: "item-7", title: "Study chair", priceNaira: 18000, sellerId: "user-7", sellerName: "Lola Eze", sellerContact: "000-000-0007", sold: false },
  { id: "item-8", title: "Portable fan", priceNaira: 9000, sellerId: "user-8", sellerName: "Sani Ibrahim", sellerContact: "000-000-0008", sold: false },
  { id: "item-9", title: "Literature anthology", priceNaira: 3500, sellerId: "user-1", sellerName: "Ada Okafor", sellerContact: "000-000-0001", sold: false },
  { id: "item-10", title: "USB-C charger", priceNaira: 6500, sellerId: "user-3", sellerName: "Zara Yusuf", sellerContact: "000-000-0003", sold: false },
  { id: "item-11", title: "Drawing set", priceNaira: 4000, sellerId: "user-5", sellerName: "Mina James", sellerContact: "000-000-0005", sold: false },
  { id: "item-12", title: "Folding table", priceNaira: 15000, sellerId: "user-7", sellerName: "Lola Eze", sellerContact: "000-000-0007", sold: false }
];
