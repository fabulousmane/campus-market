import { describe } from "vitest";
import { InMemoryStore } from "../lib/store/memory-store";
import { defineItemActionsContract } from "./contracts/item-actions.contract";

describe("in-memory item actions contract", () => {
  defineItemActionsContract(() => new InMemoryStore());
});
