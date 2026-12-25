/**
 * Upload rules, used by the browser before sending and by the server afterwards. The storage
 * buckets enforce the same size and types themselves (migrations 0009 and 0011).
 * No imports: the browser, the server and the unit tests all load this file.
 */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGES_PER_ITEM = 20;

export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export type ImageType = keyof typeof IMAGE_TYPES;

export const isImageType = (value: unknown): value is ImageType =>
  typeof value === "string" && Object.hasOwn(IMAGE_TYPES, value);

export function imageProblem(type: unknown, size: unknown): string | null {
  if (!isImageType(type)) return "Use a JPEG, PNG, WebP or AVIF image.";
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) return "The file is empty.";
  return size > IMAGE_MAX_BYTES ? "Images can be at most 5 MB." : null;
}

/** The type the bytes really are, whatever the file name or header claims. */
export function sniffImage(bytes: Uint8Array): ImageType | null {
  const text = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && text(1, 8) === "PNG\r\n\u001a\n") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (text(4, 8) === "ftyp") {
    // The major brand, or one of the compatible brands listed after it.
    const size = ((bytes[2] ?? 0) << 8) | (bytes[3] ?? 0);
    for (let at = 8; at + 4 <= Math.min(size, bytes.length); at += 4) {
      if (at !== 12 && /^avi[fs]$/.test(text(at, at + 4))) return "image/avif";
    }
  }
  return null;
}
