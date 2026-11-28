import { appError, type AppError } from "./errors";
import type { DemoUser } from "../store/store";

export const DEMO_PASSWORD = "market-demo";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface PublicUser {
  id: string;
  name: string;
}

export type LoginResult =
  | { ok: true; user: DemoUser }
  | { ok: false; error: AppError };

export function authenticateDemoUser(user: DemoUser | null, password: string): LoginResult {
  if (!user || password !== DEMO_PASSWORD) {
    return {
      ok: false,
      error: appError("INVALID_LOGIN", "The demo phone number or password is not correct.")
    };
  }

  return { ok: true, user };
}

export function toPublicUser(user: DemoUser): PublicUser {
  return { id: user.id, name: user.name };
}
