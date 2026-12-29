import { describe, expect, it } from "vitest";
import { imageError, MAX_IMAGE_BYTES } from "@/features/products/images";

const file = { type: "image/png", size: 10 };

describe("product images", () => {
  it("accepts allowed files and reports the first limit broken", () => {
    expect(imageError([file])).toBeUndefined();
    expect(imageError(Array(9).fill(file))).toBe("tooManyImages");
    expect(imageError([{ ...file, type: "image/svg+xml" }])).toBe("imageType");
    expect(imageError([{ ...file, size: MAX_IMAGE_BYTES + 1 }])).toBe("imageSize");
  });
});
