import { useRef, useState } from "react";
import { errorMessage, runAnalysis, uploadDocument } from "./api";
import { InstructionForm } from "./components/InstructionForm";
import { Results, type AnalysisState } from "./components/Results";
import { UploadPanel, type UploadItem } from "./components/UploadPanel";

const TABS = [
  { id: "setup", label: "Documents" },
  { id: "results", label: "Results" },
] as const;

export function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("setup");
  const [items, setItems] = useState<UploadItem[]>([]);
  const [instruction, setInstruction] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: "idle" });
  const nextKey = useRef(0);

  const documentIds = items.flatMap((item) => (item.status === "ready" ? [item.documentId] : []));
  const uploading = items.some((item) => item.status === "uploading");

  let hint: string | null = null;
  if (uploading) hint = "Waiting for uploads to finish.";
  else if (documentIds.length === 0) hint = "Add at least one document.";
  else if (!instruction.trim()) hint = "Add instructions.";

  async function upload(file: File) {
    const base = { key: nextKey.current++, name: file.name, size: file.size };
    const update = (next: UploadItem) =>
      setItems((current) => current.map((item) => (item.key === base.key ? next : item)));

    setItems((current) => [...current, { ...base, status: "uploading" }]);
    try {
      const { id, status, reason } = await uploadDocument(file);
      if (status === "failed") throw new Error(reason ?? "The file could not be read.");
      update({ ...base, status: "ready", documentId: id });
    } catch (error) {
      update({ ...base, status: "failed", reason: errorMessage(error) });
    }
  }

  async function run() {
    setTab("results");
    setAnalysis({ status: "loading" });
    try {
      setAnalysis({ status: "done", analysis: await runAnalysis(documentIds, instruction) });
    } catch (error) {
      setAnalysis({ status: "error", message: errorMessage(error) });
    }
  }

  return (
    <main>
      <h1>Document analysis</h1>
      <div role="tablist" className="tabs">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls="panel"
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`}>
        {tab === "setup" ? (
          <>
            <UploadPanel
              items={items}
              onAdd={(files) => files.forEach(upload)}
              onRemove={(key) => setItems((current) => current.filter((item) => item.key !== key))}
            />
            <InstructionForm
              instruction={instruction}
              onChange={setInstruction}
              hint={hint}
              running={analysis.status === "loading"}
              onRun={run}
            />
          </>
        ) : (
          <Results state={analysis} onRetry={run} />
        )}
      </div>
    </main>
  );
}
