import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-short.91.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-short.91/';

function normalizeModel(raw: string): string {
  if (/^GPT4o$/i.test(raw)) return guardSnapshot('GPT-4o');
  if (/^Claude3\.5$/i.test(raw)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^GLM4$/i.test(raw)) return 'GLM-4';
  if (/^OpenAI o1$/i.test(raw)) return 'o1';
  if (/^OpenAI o3-mini$/i.test(raw)) return 'o3-mini';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'chinese-medication-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Chinese Medication Benchmark (ACL 2025 Short, 2025.acl-short.91, Tables 1 and 4), licensed under CC BY 4.0.',
  parts: {
    dosage: { name: 'Dosage and Administration', unit: '%' },
    indication: { name: 'Indication', unit: '%' },
    contraindicated: { name: 'Contraindicated Population', unit: '%' },
    mechanism: { name: 'Mechanism of Action', unit: '%' },
    recommendation: { name: 'Medication Recommendation', unit: '%' },
    interaction: { name: 'Drug Interaction', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(
      text,
      /Close-source Models[\s\S]{0,200}Dosage and Administration/i,
      /Table 1:\s*This table presents/i,
      4000,
    );
    const sec4 = sliceBetween(
      text,
      /Task\s+Dosage and Administration\s+Indication\s+Contraindicated/i,
      /Table 4:\s*Zero-shot accuracy of reasoning models/i,
      2000,
    );

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of [
      ...parsePdfRows(sec1, { minNums: 7, maxNums: 7, skipRe: /^(?:Close-source|Open-source|Dosage|Task)/i }),
      ...parsePdfRows(sec4, { minNums: 7, maxNums: 7, skipRe: /^(?:Task|Dosage)/i }),
    ]) {
      const model = normalizeModel(r.label);
      if (seen.has(model)) continue;
      seen.add(model);
      const [dosage, indication, contraindicated, mechanism, recommendation, interaction, avg] = r.nums;
      rows.push({
        model,
        score: avg,
        metrics: {
          dosage,
          indication,
          contraindicated,
          mechanism,
          recommendation,
          interaction,
        },
      });
    }
    if (rows.length !== 16) throw new Error(`chinese-medication-benchmark: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
