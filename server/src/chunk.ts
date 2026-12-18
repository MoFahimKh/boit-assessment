export const MAX_CHUNK_CHARS = 4000;

// Splits one document's text, preferring line then word breaks near the cap.
export function chunkText(text: string, maxChars = MAX_CHUNK_CHARS): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);
    if (end < text.length) {
      const window = text.slice(start, end);
      const breakAt = window.lastIndexOf("\n") + 1 || window.lastIndexOf(" ") + 1;
      if (breakAt > 0) end = start + breakAt;
    }
    chunks.push(text.slice(start, end));
    start = end;
  }

  return chunks;
}
