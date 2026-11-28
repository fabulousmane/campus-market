export const ERROR_CODES = [
  "INVALID_LOGIN",
  "ALREADY_HELD",
  "CANNOT_HOLD_OWN",
  "ITEM_SOLD",
  "NOT_SELLER",
  "NOT_HOLDER",
  "HOLD_EXPIRED",
  "INVALID_INPUT"
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface AppError {
  code: ErrorCode;
  message: string;
}

export function appError(code: ErrorCode, message: string): AppError {
  return { code, message };
}
