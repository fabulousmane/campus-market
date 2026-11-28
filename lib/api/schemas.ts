export interface LoginInput {
  phone: string;
  password: string;
}

export interface HoldInput {
  itemId: string;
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
