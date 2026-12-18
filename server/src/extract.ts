import { extname } from "node:path";
import { parse } from "csv-parse/sync";

type Extractor = (buffer: Buffer) => string;

export type ExtractResult =
  | { status: "success"; content: string; reason: null }
  | { status: "failed"; content: null; reason: string };

function extractText(buffer: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new Error("File is not valid UTF-8 text");
  }
}

function extractCsv(buffer: Buffer): string {
  const text = extractText(buffer);
  parse(text); // throws on malformed CSV
  return text;
}

// To support a new file type, add its extractor here.
const extractors = new Map<string, Extractor>([
  [".txt", extractText],
  [".csv", extractCsv],
]);

export const supportedExtensions = [...extractors.keys()];

export function extractDocument(filename: string, buffer: Buffer): ExtractResult {
  try {
    const extractor = extractors.get(extname(filename).toLowerCase());
    if (!extractor) throw new Error("No extractor for this file type");
    return { status: "success", content: extractor(buffer), reason: null };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Extraction failed";
    return { status: "failed", content: null, reason };
  }
}
