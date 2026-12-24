import { describe, expect, it } from "vitest";
import { parseJsonPayload } from "./json";

describe("parseJsonPayload", () => {
  it("parses plain JSON", () => {
    expect(parseJsonPayload('{"ok":true}')).toEqual({ ok: true });
  });

  it("parses fenced JSON", () => {
    expect(parseJsonPayload('```json\n{"ok":true}\n```')).toEqual({ ok: true });
  });
});
