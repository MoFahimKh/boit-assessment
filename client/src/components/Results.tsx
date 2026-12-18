import type { Analysis, Finding } from "../api";
import { ComparisonTable } from "./ComparisonTable";
import { FindingCard } from "./FindingCard";

export type AnalysisState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; analysis: Analysis };

const SECTIONS: { kind: Finding["kind"]; title: string; empty: string }[] = [
  { kind: "discrepancy", title: "Discrepancies", empty: "No discrepancies found." },
  { kind: "missing", title: "Missing information", empty: "Nothing missing." },
  { kind: "observation", title: "Other findings", empty: "No other findings." },
];

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error-box" role="alert">
      <div>
        <strong>The analysis failed</strong>
        <p>{message}</p>
      </div>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function Results({ state, onRetry }: { state: AnalysisState; onRetry: () => void }) {
  if (state.status === "idle") {
    return <p className="placeholder muted">Run an analysis to see results here.</p>;
  }
  if (state.status === "loading") {
    return (
      <p className="placeholder" role="status">
        <span className="spinner" aria-hidden="true" /> Analyzing documents…
      </p>
    );
  }
  if (state.status === "error") return <ErrorBox message={state.message} onRetry={onRetry} />;

  const { documents, combined, instruction, reason } = state.analysis;
  const filenames = new Map(documents.map((document) => [document.documentId, document.filename]));

  return (
    <>
      {combined ? (
        <section>
          <p className="muted">{instruction}</p>
          <p className="answer">{combined.answer}</p>
        </section>
      ) : (
        <ErrorBox message={reason ?? "No result was produced."} onRetry={onRetry} />
      )}

      <section>
        <h2>Summary comparison</h2>
        <ComparisonTable documents={documents} />
      </section>

      {combined &&
        SECTIONS.map(({ kind, title, empty }) => {
          const findings = combined.findings.filter((finding) => finding.kind === kind);
          return (
            <section key={kind}>
              <h2>
                {title} <span className="muted">{findings.length}</span>
              </h2>
              {findings.length === 0 ? (
                <p className="muted">{empty}</p>
              ) : (
                <ul className="findings">
                  {findings.map((finding, index) => (
                    <FindingCard key={index} finding={finding} filenames={filenames} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
    </>
  );
}
