import { describe, expect, it } from "vitest";
import { isImageMimeType, isVideoMimeType } from "./utils";

describe("mime type helpers", () => {
  it("returns false for empty mime types", () => {
    expect(isImageMimeType()).toBe(false);
    expect(isImageMimeType("")).toBe(false);
    expect(isImageMimeType(null)).toBe(false);
    expect(isVideoMimeType()).toBe(false);
    expect(isVideoMimeType("")).toBe(false);
    expect(isVideoMimeType(null)).toBe(false);
  });

  it("matches image and video prefixes", () => {
    expect(isImageMimeType("image/png")).toBe(true);
    expect(isImageMimeType("video/mp4")).toBe(false);
    expect(isVideoMimeType("video/mp4")).toBe(true);
    expect(isVideoMimeType("image/png")).toBe(false);
  });
});
