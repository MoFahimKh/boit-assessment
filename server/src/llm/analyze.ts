import { z } from "zod";
import { chunkText } from "../chunk.js";
import type { Fact } from "../fact.js";
import {
  combinedAnalysisSchema,
  documentAnalysisSchema,
  type CombinedAnalysis,
  type CombineRequest,
  type DocumentAnalysis,
  type LLMProvider,
} from "./provider.js";

const MAX_ATTEMPTS = 2;

async function callValidated<T>(
  schema: z.ZodType<T>,
  call: (previousError?: string) => Promise<unknown>,
): Promise<T> {
  let previousError: string | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const result = schema.safeParse(await call(previousError));
      if (result.success) return result.data;
      previousError = `Invalid model output: ${z.prettifyError(result.error)}`;
    } catch (error) {
      previousError = error instanceof Error ? error.message : "Model call failed";
    }
  }
  throw new Error(previousError);
}

export async function analyzeDocument(
  provider: LLMProvider,
  document: { instruction: string; filename: string; text: string; facts: Fact[] },
): Promise<DocumentAnalysis> {
  const parts: DocumentAnalysis[] = [];
  for (const text of chunkText(document.text)) {
    parts.push(
      await callValidated(documentAnalysisSchema, (previousError) =>
        provider.analyzeDocument({ ...document, text, previousError }),
      ),
    );
  }
  return {
    summary: parts.map((part) => part.summary).join("\n"),
    findings: parts.flatMap((part) => part.findings),
  };
}

export function combineAnalyses(
  provider: LLMProvider,
  request: CombineRequest,
): Promise<CombinedAnalysis> {
  return callValidated(combinedAnalysisSchema, (previousError) =>
    provider.combine({ ...request, previousError }),
  );
}
