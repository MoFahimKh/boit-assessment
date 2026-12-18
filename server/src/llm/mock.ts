import { FACT_LABELS } from "../fact.js";
import type {
  AnalyzeRequest,
  CombinedAnalysis,
  CombineRequest,
  DocumentAnalysis,
  LLMProvider,
} from "./provider.js";

const STOP_WORDS = new Set(["the", "and", "all", "any", "are", "for", "from", "with", "what", "find", "list"]);

function keywordsOf(instruction: string): string[] {
  const words = instruction.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [];
  return words.filter((word) => !STOP_WORDS.has(word)).map((word) => word.replace(/s$/, ""));
}

type Finding = CombinedAnalysis["findings"][number];

const MAX_VALUES_SHOWN = 3;

function showValues(values: string[]): string {
  const extra = values.length - MAX_VALUES_SHOWN;
  return values.slice(0, MAX_VALUES_SHOWN).join(", ") + (extra > 0 ? ` (+${extra} more)` : "");
}

// Compares each kind of fact across documents, limited to those the instruction names, if any.
function compareFacts({ instruction, documents }: CombineRequest): Finding[] {
  const keywords = keywordsOf(instruction);
  const named = FACT_LABELS.filter((label) =>
    keywords.some((keyword) => label.toLowerCase().includes(keyword)),
  );

  return (named.length > 0 ? named : FACT_LABELS).flatMap((label) => {
    const valuesByDocument = documents.map(({ documentId, filename, facts }) => ({
      documentId,
      filename,
      values: facts.filter((fact) => fact.label === label).map((fact) => fact.value),
    }));
    const having = valuesByDocument.filter(({ values }) => values.length > 0);
    const lacking = valuesByDocument.filter(({ values }) => values.length === 0);
    const findings: Finding[] = [];

    if (lacking.length > 0 && (having.length > 0 || named.length > 0)) {
      findings.push({
        kind: "missing",
        claim: `No ${label} found in ${lacking.map(({ filename }) => filename).join(", ")}`,
        sources: having.map(({ documentId, values }) => ({ documentId, excerpt: values[0] ?? "" })),
      });
    }

    const distinct = new Set(having.map(({ values }) => [...values].sort().join("|")));
    if (distinct.size > 1) {
      findings.push({
        kind: "discrepancy",
        claim: `${label} differs: ${having.map(({ filename, values }) => `${filename} has ${showValues(values)}`).join("; ")}`,
        sources: having.flatMap(({ documentId, values }) =>
          values.slice(0, MAX_VALUES_SHOWN).map((excerpt) => ({ documentId, excerpt })),
        ),
      });
    }

    return findings;
  });
}

// Deterministic stand-in: picks lines matching the instruction's keywords or fact labels.
export class MockProvider implements LLMProvider {
  async analyzeDocument({ instruction, filename, text, facts }: AnalyzeRequest): Promise<DocumentAnalysis> {
    const keywords = keywordsOf(instruction);
    const findings = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => {
        const labels = facts.filter((fact) => line.includes(fact.value)).map((fact) => fact.label);
        const searchable = [line, ...labels].join(" ").toLowerCase();
        return line && keywords.some((keyword) => searchable.includes(keyword));
      })
      .map((line) => ({ claim: line, excerpt: line }));

    return { summary: `[mock] ${findings.length} relevant line(s) in ${filename}`, findings };
  }

  async combine(request: CombineRequest): Promise<CombinedAnalysis> {
    const { instruction, documents } = request;
    const sourcesByClaim = new Map<string, Finding["sources"]>();
    for (const { documentId, analysis } of documents) {
      for (const { claim, excerpt } of analysis.findings) {
        const sources = sourcesByClaim.get(claim) ?? [];
        sourcesByClaim.set(claim, [...sources, { documentId, excerpt }]);
      }
    }

    const observations = [...sourcesByClaim].map(([claim, sources]) => ({
      kind: "observation" as const,
      claim,
      sources,
    }));
    const findings = [...compareFacts(request), ...observations];
    return {
      answer: `[mock] "${instruction}": ${findings.length} finding(s) across ${documents.length} document(s)`,
      findings,
    };
  }
}
