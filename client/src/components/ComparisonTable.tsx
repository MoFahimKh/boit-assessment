import type { DocumentResult } from "../api";

const FACT_ROWS = [
  { label: "date", heading: "Dates" },
  { label: "rupee amount", heading: "Rupee amounts" },
  { label: "PAN-like ID", heading: "PAN-like IDs" },
  { label: "GST-like ID", heading: "GST-like IDs" },
];
const MAX_VALUES = 5;

function FactCell({ document, label }: { document: DocumentResult; label: string }) {
  if (!document.facts) return <td className="muted">Not available</td>;

  const values = document.facts.filter((fact) => fact.label === label).map((fact) => fact.value);
  if (values.length === 0) return <td className="muted">None found</td>;
  return (
    <td>
      {values.slice(0, MAX_VALUES).map((value) => (
        <div key={value}>{value}</div>
      ))}
      {values.length > MAX_VALUES && <div className="muted">+{values.length - MAX_VALUES} more</div>}
    </td>
  );
}

export function ComparisonTable({ documents }: { documents: DocumentResult[] }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <td />
            {documents.map((document) => (
              <th key={document.documentId} scope="col">
                {document.filename}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Summary</th>
            {documents.map((document) => (
              <td key={document.documentId} className={document.status === "failed" ? "error-text" : "summary"}>
                {document.status === "failed" ? `Failed: ${document.reason}` : document.analysis?.summary}
              </td>
            ))}
          </tr>
          {FACT_ROWS.map(({ label, heading }) => (
            <tr key={label}>
              <th scope="row">{heading}</th>
              {documents.map((document) => (
                <FactCell key={document.documentId} document={document} label={label} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
