/** حدود docs/02 | صور المنتجات */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 8;

export type ImageError = "imageType" | "imageSize" | "tooManyImages";

export function imageError(files: Pick<File, "type" | "size">[]): ImageError | undefined {
  if (files.length > MAX_IMAGES) return "tooManyImages";
  if (files.some((file) => !IMAGE_TYPES.includes(file.type))) return "imageType";
  if (files.some((file) => file.size === 0 || file.size > MAX_IMAGE_BYTES)) return "imageSize";
}
