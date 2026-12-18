import { useState, type DragEvent } from "react";

export type UploadItem = {
  key: number;
  name: string;
  size: number;
} & (
  | { status: "uploading" }
  | { status: "ready"; documentId: number }
  | { status: "failed"; reason: string }
);

type Props = {
  items: UploadItem[];
  onAdd: (files: File[]) => void;
  onRemove: (key: number) => void;
};

const STATUS_TEXT = { uploading: "Uploading…", ready: "Ready", failed: "Failed" };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function UploadPanel({ items, onAdd, onRemove }: Props) {
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    onAdd([...event.dataTransfer.files]);
  }

  return (
    <section>
      <h2>Documents</h2>
      <label
        className={dragging ? "dropzone dragging" : "dropzone"}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          accept=".txt,.csv"
          className="visually-hidden"
          onChange={(event) => {
            onAdd([...(event.target.files ?? [])]);
            event.target.value = ""; // lets the same file be picked again
          }}
        />
        <strong>Drop files here or click to choose</strong>
        <span className="muted">.txt or .csv, up to 10 MB each</span>
      </label>

      {items.length > 0 && (
        <ul className="files" aria-live="polite">
          {items.map((item) => (
            <li key={item.key}>
              <div className="file-info">
                <span className="file-name">{item.name}</span>
                <span className="muted">{formatSize(item.size)}</span>
                {item.status === "failed" && <p className="error-text">{item.reason}</p>}
              </div>
              <span className={`status ${item.status}`}>
                {item.status === "uploading" && <span className="spinner" aria-hidden="true" />}
                {STATUS_TEXT[item.status]}
              </span>
              <button
                type="button"
                className="quiet"
                aria-label={`Remove ${item.name}`}
                onClick={() => onRemove(item.key)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
