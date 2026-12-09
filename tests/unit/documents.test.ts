import { describe, it, expect } from "vitest";
import { hashPin, constantTimeEquals, pinMatches } from "@/lib/documents/pin";
import { validateDocumentUpload, sanitizeStorageFilename, formatFileSize } from "@/lib/documents/validate";

describe("hashPin / constantTimeEquals", () => {
  it("is deterministic for the same input", () => {
    expect(hashPin("1234")).toBe(hashPin("1234"));
  });

  it("differs for different input", () => {
    expect(hashPin("1234")).not.toBe(hashPin("4321"));
  });

  it("constantTimeEquals matches equal strings and rejects different ones", () => {
    expect(constantTimeEquals("abc", "abc")).toBe(true);
    expect(constantTimeEquals("abc", "abd")).toBe(false);
    expect(constantTimeEquals("abc", "abcd")).toBe(false);
  });
});

describe("pinMatches", () => {
  it("matches the correct PIN against the configured one", () => {
    expect(pinMatches("5678", "5678")).toBe(true);
  });

  it("rejects an incorrect PIN", () => {
    expect(pinMatches("0000", "5678")).toBe(false);
  });

  it("never matches when no PIN is configured (never defaults to open)", () => {
    expect(pinMatches("", "")).toBe(false);
    expect(pinMatches("anything", "")).toBe(false);
  });
});

describe("validateDocumentUpload", () => {
  const valid = { sizeBytes: 1024, mimeType: "application/pdf", category: "Identity" };

  it("accepts a valid PDF upload", () => {
    expect(validateDocumentUpload(valid)).toBeNull();
  });

  it("rejects a file over the 20MB limit", () => {
    expect(validateDocumentUpload({ ...valid, sizeBytes: 21 * 1024 * 1024 })).toMatch(/20MB/);
  });

  it("rejects an empty file", () => {
    expect(validateDocumentUpload({ ...valid, sizeBytes: 0 })).toMatch(/empty/i);
  });

  it("rejects an unsupported mime type", () => {
    expect(validateDocumentUpload({ ...valid, mimeType: "application/zip" })).toMatch(/unsupported/i);
  });

  it("rejects an invalid category", () => {
    expect(validateDocumentUpload({ ...valid, category: "Not A Category" })).toMatch(/invalid category/i);
  });
});

describe("sanitizeStorageFilename", () => {
  it("strips unsafe characters", () => {
    expect(sanitizeStorageFilename("aadhaar card (front)!.jpg")).toBe("aadhaar_card__front__.jpg");
  });

  it("replaces unsafe characters one-for-one rather than collapsing them", () => {
    expect(sanitizeStorageFilename("???")).toBe("___");
  });

  it("falls back to a default name for an empty filename", () => {
    expect(sanitizeStorageFilename("")).toBe("file");
  });
});

describe("formatFileSize", () => {
  it("formats bytes, KB and MB appropriately", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});
