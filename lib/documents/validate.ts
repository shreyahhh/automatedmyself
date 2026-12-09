export const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
]);

export const DOCUMENT_CATEGORIES = ["Identity", "Education", "Financial", "Other"] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export interface DocumentUploadInput {
  sizeBytes: number;
  mimeType: string;
  category: string;
}

/** Returns an error message, or null when the upload is valid. */
export function validateDocumentUpload(input: DocumentUploadInput): string | null {
  if (input.sizeBytes <= 0) return "The file appears to be empty.";
  if (input.sizeBytes > MAX_DOCUMENT_SIZE_BYTES) return "File is larger than 20MB.";
  if (!ALLOWED_DOCUMENT_MIME_TYPES.has(input.mimeType)) return `Unsupported file type: ${input.mimeType || "unknown"}.`;
  if (!DOCUMENT_CATEGORIES.includes(input.category as DocumentCategory)) return "Invalid category.";
  return null;
}

/** Storage paths are plain keys in the bucket — strip anything but safe filename characters. */
export function sanitizeStorageFilename(filename: string): string {
  const safe = filename.replace(/[^\w.-]/g, "_");
  return safe.length > 0 ? safe : "file";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
