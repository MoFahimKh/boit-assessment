export const FACT_LABELS = ["date", "rupee amount", "PAN-like ID", "GST-like ID"] as const;

export type Fact = { label: (typeof FACT_LABELS)[number]; value: string };

const MONTH =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
// Comma groups must look like 1,50,000 so adjacent CSV fields aren't absorbed.
const NUMBER = "(?:\\d{1,3}(?:,\\d{2,3})*,\\d{3}(?!\\d)|\\d+)(?:\\.\\d+)?";
const UNIT = "(?:\\s*(?:thousand|lakhs?|lacs?|crores?|cr)\\b)?";

const patterns: { label: Fact["label"]; regex: RegExp }[] = [
  // 2024-03-15
  { label: "date", regex: /\b\d{4}-\d{2}-\d{2}\b/g },
  // 15/03/2024, 15-03-24, 15.03.2024
  {
    label: "date",
    regex: /\b\d{1,2}(?:[/-]\d{1,2}[/-](?:\d{4}|\d{2})|\.\d{1,2}\.\d{4})\b/g,
  },
  // 15 March 2024, 15th Mar, 2024
  {
    label: "date",
    regex: new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?[ -]${MONTH}\\.?,?[ -]\\d{4}\\b`, "gi"),
  },
  // March 15, 2024
  {
    label: "date",
    regex: new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?,? \\d{4}\\b`, "gi"),
  },
  // ₹1,50,000.00, Rs. 5 lakh, INR 500
  {
    label: "rupee amount",
    regex: new RegExp(`(?:₹|\\bRs\\.?|\\bINR)\\s*${NUMBER}${UNIT}`, "gi"),
  },
  // 5 lakh rupees
  {
    label: "rupee amount",
    regex: new RegExp(`\\b${NUMBER}${UNIT}\\s*rupees\\b`, "gi"),
  },
  { label: "PAN-like ID", regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { label: "GST-like ID", regex: /\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/g },
];

export function extractFacts(text: string): Fact[] {
  return patterns.flatMap(({ label, regex }) => {
    const values = new Set(text.match(regex));
    return [...values].map((value) => ({ label, value }));
  });
}
