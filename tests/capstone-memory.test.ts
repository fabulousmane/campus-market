import { describe } from "vitest";
import { InMemoryStore } from "../lib/store/memory-store";
import { defineCapstoneContract } from "./contracts/capstone.contract";

describe("Requirements 1-12 in-memory contract", () => {
  defineCapstoneContract(() => new InMemoryStore());
});
