export interface LoginInput {
  phone: string;
  password: string;
}

export interface HoldInput {
  itemId: string;
}

export interface ItemEditInput {
  title: string;
  priceNaira: number;
}

export interface PurchaseInput {
  paymentMethod: "wallet" | "online";
}

export type SchemaResult<T> =
  | { success: true; data: T }
  | { success: false };

export function parseLoginInput(value: unknown): SchemaResult<LoginInput> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false };
  }

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);

  if (
    keys.length !== 2 ||
    !keys.includes("phone") ||
    !keys.includes("password") ||
    typeof record.phone !== "string" ||
    typeof record.password !== "string" ||
    record.phone.length > 32 ||
    record.password.length > 128
  ) {
    return { success: false };
  }

  return {
    success: true,
    data: { phone: record.phone, password: record.password }
  };
}

export function parseHoldInput(value: unknown): SchemaResult<HoldInput> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false };
  }

  const record = value as Record<string, unknown>;

  if (
    Object.keys(record).length !== 1 ||
    typeof record.itemId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(record.itemId)
  ) {
    return { success: false };
  }

  return { success: true, data: { itemId: record.itemId } };
}

export function parseEmptyInput(value: unknown): SchemaResult<Record<string, never>> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    Object.keys(value).length !== 0
  ) {
    return { success: false };
  }

  return { success: true, data: {} };
}

export function parsePurchaseInput(value: unknown): SchemaResult<PurchaseInput> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    Object.keys(value).length !== 1
  ) {
    return { success: false };
  }

  const record = value as Record<string, unknown>;

  if (record.paymentMethod !== "wallet" && record.paymentMethod !== "online") {
    return { success: false };
  }

  return { success: true, data: { paymentMethod: record.paymentMethod } };
}

export function parseItemEditInput(value: unknown): SchemaResult<ItemEditInput> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false };
  }

  const record = value as Record<string, unknown>;

  if (
    Object.keys(record).length !== 2 ||
    !Object.hasOwn(record, "title") ||
    !Object.hasOwn(record, "priceNaira") ||
    typeof record.title !== "string" ||
    record.title.length > 60 ||
    record.title.trim().length < 1 ||
    record.title.trim().length > 60 ||
    typeof record.priceNaira !== "number" ||
    !Number.isInteger(record.priceNaira) ||
    record.priceNaira < 1 ||
    record.priceNaira > 10_000_000
  ) {
    return { success: false };
  }

  return {
    success: true,
    data: { title: record.title.trim(), priceNaira: record.priceNaira }
  };
}
