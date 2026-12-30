import { describe, expect, it } from "vitest";
import { normalizeAndValidatePhone } from "../src/index.js";

describe("phone-validation", () => {
  it("normalizes Indian mobile numbers to E.164 when defaulting to +91", () => {
    const res = normalizeAndValidatePhone("9876543210", "IN");
    expect(res.valid).toBe(true);
    expect(res.e164).toBe("+919876543210");
  });

  it("rejects invalid or incomplete phone numbers", () => {
    const res = normalizeAndValidatePhone("12345", "IN");
    expect(res.valid).toBe(false);
    expect(res.e164).toBeNull();
  });
});
