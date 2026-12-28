import { isImage } from "./model";

const accepted = ["image/png", "image/jpeg", "image/webp"];

/** يصغر الصورة في المتصفح ويعيدها data URL بصيغة WebP، أو يرمي نوع الخطأ */
export async function toDataImage(file: File, maxWidth: number): Promise<string> {
  if (!accepted.includes(file.type)) throw new Error("imageType");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/webp", 0.82);
  if (!isImage(data)) throw new Error("imageSize");
  return data;
}
