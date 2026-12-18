import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { MockProvider } from "./llm/mock.js";
import { runAnalysis, type StoredDocument } from "./pipeline.js";

const requestSchema = z.object({
  documentIds: z.array(z.number().int().positive()).min(1),
  instruction: z.string().trim().min(1),
});

type AnalysisRow = { documents: string; combined: string | null };

const findDocument = db.prepare<[number], StoredDocument>(
  "SELECT id, filename, content, reason FROM documents WHERE id = ?",
);
const findAnalysis = db.prepare<[number], AnalysisRow>("SELECT * FROM analyses WHERE id = ?");
const insertAnalysis = db.prepare<[object], AnalysisRow>(`
  INSERT INTO analyses (instruction, status, reason, documents, combined)
  VALUES (@instruction, @status, @reason, @documents, @combined)
  RETURNING *
`);

const toResponse = (row: AnalysisRow) => ({
  ...row,
  documents: JSON.parse(row.documents),
  combined: row.combined && JSON.parse(row.combined),
});

const provider = new MockProvider();

export const analysisRouter = Router();

analysisRouter.post("/", async (req, res) => {
  const body = requestSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ status: "failed", reason: z.prettifyError(body.error) });
    return;
  }

  const { instruction } = body.data;
  const ids = [...new Set(body.data.documentIds)];
  const documents = ids.map((id) => findDocument.get(id)).filter((document) => document !== undefined);
  if (documents.length < ids.length) {
    const found = new Set(documents.map((document) => document.id));
    const missing = ids.filter((id) => !found.has(id));
    res.status(404).json({ status: "failed", reason: `Document not found: ${missing.join(", ")}` });
    return;
  }

  const result = await runAnalysis(provider, documents, instruction);
  const row = insertAnalysis.get({
    instruction,
    status: result.status,
    reason: result.reason,
    documents: JSON.stringify(result.documents),
    combined: result.combined && JSON.stringify(result.combined),
  });
  res.status(201).json(row && toResponse(row));
});

analysisRouter.get("/:id", (req, res) => {
  const row = findAnalysis.get(Number(req.params.id));
  if (!row) {
    res.status(404).json({ status: "failed", reason: "Analysis not found" });
    return;
  }
  res.json(toResponse(row));
});
