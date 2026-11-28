export interface LoginInput {
  phone: string;
  password: string;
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
