import type { Finding } from "./api";

export function findingToMarkdown(finding: Finding, filenames: Map<number, string>): string {
  const sources = finding.sources.map(({ documentId, excerpt, verified }) => {
    const name = filenames.get(documentId) ?? `Document ${documentId}`;
    const quote = excerpt.replace(/\s+/g, " ").trim();
    return `- ${verified ? "✓ Verified" : "✗ Not verified"}: ${name}\n  > ${quote}`;
  });
  return [`**${finding.kind}:** ${finding.claim}`, ...(sources.length > 0 ? [sources.join("\n")] : [])].join("\n\n");
}
