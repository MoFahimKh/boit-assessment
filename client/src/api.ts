export type UploadedDocument = {
  id: number;
  filename: string;
  status: "success" | "failed";
  reason: string | null;
};

export type Source = { documentId: number; excerpt: string; verified: boolean };

export type Finding = {
  kind: "discrepancy" | "missing" | "observation";
  claim: string;
  sources: Source[];
};

export type DocumentResult = {
  documentId: number;
  filename: string;
  status: "success" | "failed";
  reason?: string;
  facts?: { label: string; value: string }[];
  analysis?: { summary: string };
};

export type Analysis = {
  id: number;
  instruction: string;
  status: "success" | "failed";
  reason: string | null;
  documents: DocumentResult[];
  combined: { answer: string; findings: Finding[] } | null;
};

async function post<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", ...init });
  } catch {
    throw new Error("Can't reach the server. Check that it is running.");
  }

  // Proxy and crash errors aren't JSON
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new Error(body?.reason ?? `The server returned an error (${response.status}).`);
  }
  return body as T;
}

export function uploadDocument(file: File): Promise<UploadedDocument> {
  const form = new FormData();
  form.append("file", file);
  return post("/api/documents", { body: form });
}

export function runAnalysis(documentIds: number[], instruction: string): Promise<Analysis> {
  return post("/api/analysis", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ documentIds, instruction }),
  });
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
