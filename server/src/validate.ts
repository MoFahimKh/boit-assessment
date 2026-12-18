import { extname } from "node:path";
import { supportedExtensions } from "./extract.js";

type ValidationResult =
  | { ok: true; file: Express.Multer.File }
  | { ok: false; httpStatus: number; reason: string };

function reject(httpStatus: number, reason: string): ValidationResult {
  return { ok: false, httpStatus, reason };
}

export function validateFile(
  file: Express.Multer.File | undefined,
): ValidationResult {
  if (!file) return reject(400, "No file uploaded in the 'file' field");

  const extension = extname(file.originalname).toLowerCase();
  if (!supportedExtensions.includes(extension)) {
    return reject(
      415,
      `Unsupported file type '${extension}'. Supported: ${supportedExtensions.join(", ")}`,
    );
  }

  if (file.size === 0) return reject(400, "File is empty");

  // Catches binaries renamed to a text extension, e.g. app.exe -> app.txt
  if (file.buffer.includes(0)) {
    return reject(415, `File content is binary, not ${extension} text`);
  }

  return { ok: true, file };
}
