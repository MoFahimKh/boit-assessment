const normalizeWhitespace = (text: string) => text.replace(/\s+/g, " ").trim();

// Only whitespace differences are tolerated; wording and case must match.
export function isVerified(excerpt: string, documentText: string | undefined): boolean {
  const needle = normalizeWhitespace(excerpt);
  if (!needle || documentText === undefined) return false;
  return normalizeWhitespace(documentText).includes(needle);
}
