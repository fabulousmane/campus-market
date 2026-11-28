import { describe } from "vitest";
import { InMemoryStore } from "../lib/store/memory-store";
import { defineStoreContract } from "./contracts/store.contract";

describe("in-memory store contract", () => {
  defineStoreContract(() => new InMemoryStore());
});
