// shortcut: the Access Management API proxy rejects bodies over ~1 MB (413);
// raise this (and serverActions.bodySizeLimit) once that limit is raised.
export const MAX_IMAGE_UPLOAD_BYTES = 1 * 1024 * 1024;

// No SVG: it can carry script, and the store serves files from a public URL.
const IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

/** The declared type is on the allowlist (browsers leave `.ico` untyped). */
export function isAllowedImageType(file: File | Blob): boolean {
  const ico =
    file.type === "" && /\.ico$/i.test((file as Partial<File>).name ?? "");
  return IMAGE_TYPES.has(file.type) || ico;
}

export function imageUploadProblem(
  file: File | Blob,
  maxBytes = MAX_IMAGE_UPLOAD_BYTES,
): "notImage" | "tooLarge" | null {
  if (!isAllowedImageType(file)) return "notImage";
  if (file.size > maxBytes) return "tooLarge";
  return null;
}

const ascii = (head: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...head.subarray(from, to));

/** The real format, from the file's first 12 bytes; `null` when it is none of the allowed ones. */
export function sniffImageType(head: Uint8Array): string | null {
  if (
    head.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (b, i) => head[i] === b,
    )
  )
    return "image/png";
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)
    return "image/jpeg";
  if (/^GIF8[79]a$/.test(ascii(head, 0, 6))) return "image/gif";
  if (ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WEBP")
    return "image/webp";
  if (head[0] === 0 && head[1] === 0 && head[2] === 1 && head[3] === 0)
    return "image/x-icon";
  return null;
}

export async function readImageType(file: Blob): Promise<string | null> {
  return sniffImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
}
