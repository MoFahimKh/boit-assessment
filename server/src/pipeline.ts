import { extractFacts } from "./fact.js";
import { analyzeDocument, combineAnalyses } from "./llm/analyze.js";
import type { CombineRequest, LLMProvider } from "./llm/provider.js";
import { isVerified } from "./provenance.js";

export type StoredDocument = {
  id: number;
  filename: string;
  content: string | null;
  reason: string | null;
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function analyzeOne(provider: LLMProvider, document: StoredDocument, instruction: string) {
  const { id: documentId, filename, content } = document;
  if (content === null) {
    return { documentId, filename, status: "failed" as const, reason: document.reason };
  }

  const facts = extractFacts(content);
  try {
    const analysis = await analyzeDocument(provider, { instruction, filename, text: content, facts });
    return { documentId, filename, status: "success" as const, facts, analysis };
  } catch (error) {
    return { documentId, filename, status: "failed" as const, reason: messageOf(error), facts };
  }
}

async function combine(provider: LLMProvider, request: CombineRequest, texts: Map<number, string>) {
  const { answer, findings } = await combineAnalyses(provider, request);
  return {
    answer,
    findings: findings.map(({ sources, ...finding }) => ({
      ...finding,
      sources: sources.map((source) => ({
        ...source,
        verified: isVerified(source.excerpt, texts.get(source.documentId)),
      })),
    })),
  };
}

export async function runAnalysis(
  provider: LLMProvider,
  storedDocuments: StoredDocument[],
  instruction: string,
) {
  const documents: Awaited<ReturnType<typeof analyzeOne>>[] = [];
  for (const document of storedDocuments) {
    documents.push(await analyzeOne(provider, document, instruction));
  }

  const analyzed = documents.filter((document) => document.status === "success");
  if (analyzed.length === 0) {
    return { status: "failed", reason: "No document could be analyzed", documents, combined: null };
  }

  const analyzedIds = new Set(analyzed.map((document) => document.documentId));
  const texts = new Map(
    storedDocuments
      .filter((document) => analyzedIds.has(document.id))
      .map((document) => [document.id, document.content ?? ""]),
  );

  try {
    const request = {
      instruction,
      documents: analyzed.map(({ documentId, filename, facts, analysis }) => ({ documentId, filename, facts, analysis })),
    };
    const combined = await combine(provider, request, texts);
    return { status: "success", reason: null, documents, combined };
  } catch (error) {
    return { status: "failed", reason: messageOf(error), documents, combined: null };
  }
}
