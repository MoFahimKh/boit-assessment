import { useState } from "react";
import type { Finding } from "../api";
import { findingToMarkdown } from "../markdown";

type Props = { finding: Finding; filenames: Map<number, string> };

export function FindingCard({ finding, filenames }: Props) {
  const [copyLabel, setCopyLabel] = useState("Copy as Markdown");

  async function copy() {
    try {
      await navigator.clipboard.writeText(findingToMarkdown(finding, filenames));
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Copy failed");
    }
    setTimeout(() => setCopyLabel("Copy as Markdown"), 2000);
  }

  return (
    <li className="finding">
      <div className="finding-head">
        <span className={`tag ${finding.kind}`}>{finding.kind}</span>
        <button type="button" className="quiet" aria-live="polite" onClick={copy}>
          {copyLabel}
        </button>
      </div>
      <p className="claim">{finding.claim}</p>
      {finding.sources.length > 0 && (
        <ul className="sources">
          {finding.sources.map((source, index) => (
            <li key={index}>
              <span className={source.verified ? "badge verified" : "badge unverified"}>
                <span aria-hidden="true">{source.verified ? "✓" : "✗"}</span>
                {filenames.get(source.documentId) ?? `Document ${source.documentId}`}
                <span className="badge-state">{source.verified ? "Verified" : "Not verified"}</span>
              </span>
              <q>{source.excerpt}</q>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
