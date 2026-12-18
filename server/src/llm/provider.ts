import { z } from "zod";
import type { Fact } from "../fact.js";

export const documentAnalysisSchema = z.object({
  summary: z.string().min(1),
  findings: z.array(z.object({ claim: z.string().min(1), excerpt: z.string().min(1) })),
});

export const combinedAnalysisSchema = z.object({
  answer: z.string().min(1),
  findings: z.array(
    z
      .object({
        kind: z.enum(["discrepancy", "missing", "observation"]),
        claim: z.string().min(1),
        sources: z.array(z.object({ documentId: z.number().int(), excerpt: z.string().min(1) })),
      })
      .refine(({ kind, sources }) => kind === "missing" || sources.length > 0, {
        error: "Only 'missing' findings may have no sources",
        path: ["sources"],
      }),
  ),
});

export type DocumentAnalysis = z.infer<typeof documentAnalysisSchema>;
export type CombinedAnalysis = z.infer<typeof combinedAnalysisSchema>;

export type AnalyzeRequest = {
  instruction: string;
  filename: string;
  text: string;
  facts: Fact[];
  previousError?: string | undefined;
};

// Carries per-document results only, never document text.
export type CombineRequest = {
  instruction: string;
  documents: { documentId: number; filename: string; facts: Fact[]; analysis: DocumentAnalysis }[];
  previousError?: string | undefined;
};

// Output is unknown because model output must be validated before use.
export interface LLMProvider {
  analyzeDocument(request: AnalyzeRequest): Promise<unknown>;
  combine(request: CombineRequest): Promise<unknown>;
}
