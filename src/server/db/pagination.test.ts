import { describe, expect, it } from "vitest";
import {
  cursorPageArgs,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  normalizePageSize,
} from "./pagination";

describe("normalizePageSize", () => {
  it("uses the default page size when take is omitted", () => {
    expect(normalizePageSize()).toBe(DEFAULT_PAGE_SIZE);
  });

  it("caps oversized page requests", () => {
    expect(normalizePageSize(500)).toBe(MAX_PAGE_SIZE);
  });

  it("falls back to the default for invalid sizes", () => {
    expect(normalizePageSize(0)).toBe(DEFAULT_PAGE_SIZE);
    expect(normalizePageSize(-4)).toBe(DEFAULT_PAGE_SIZE);
  });
});

describe("cursorPageArgs", () => {
  it("returns take-only args for the first page", () => {
    expect(cursorPageArgs({ take: 10 })).toEqual({ take: 10 });
  });

  it("skips the cursor row on later pages", () => {
    expect(cursorPageArgs({ cursor: "card_1", take: 10 })).toEqual({
      take: 10,
      skip: 1,
      cursor: { id: "card_1" },
    });
  });
});
