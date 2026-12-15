import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Full model specifications from Section 5.2 of the paper
const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  o3: 'o3',
  'o4-mini': 'o4-mini',
  'Claude-Sonnet-4': 'Claude Sonnet 4',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro (snapshot unspecified)',
  'DeepSeek-R1': 'DeepSeek-R1 (snapshot unspecified)',
  'GPT-4.1': 'GPT-4.1',
  'Llama-4-Maverick': 'Llama 4 Maverick',
  'DeepSeek-V3': 'DeepSeek-V3 (snapshot unspecified)',
  'Claude-3.5-Haiku': 'Claude 3.5 Haiku',
  'Gemma-3': 'Gemma 3 27B',
  'Gemini-2.5-Flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'Llama-4-Scout': 'Llama 4 Scout',
};

const board: Leaderboard = {
  benchmark: 'openexempt',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1328/',
  feed: 'https://aclanthology.org/2026.findings-acl.1328.pdf',
  terms: 'Table 1 from the OpenExempt paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Mean sample-based F1 across all five bankruptcy exemption reasoning tasks and the Basic, Intermediate, and Advanced Competency suites, scaled to percentage.',
  parts: {
    basic: { name: 'Basic Competency', group: 'Suite' },
    intermediate: { name: 'Intermediate Competency', group: 'Suite' },
    advanced: { name: 'Advanced Competency', group: 'Suite' },
    ae: { name: 'Allowable Exemptions (AE)', group: 'Task' },
    ec: { name: 'Exemption Classification (EC)', group: 'Task' },
    ev: { name: 'Exemption Valuation (EV)', group: 'Task' },
    na: { name: 'Non-Exempt Allocation (NA)', group: 'Task' },
    oe: { name: 'Optimal Exemption Schedule (OE)', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+1:\s*Model performance/, /5\s+Results/, 4000);
    const rows: LeaderboardRow[] = [];
    const tripleRe = /(\.\d+|\d+\.\d+)\s*\/\s*(\.\d+|\d+\.\d+)\s*\/\s*(\.\d+|\d+\.\d+)/g;

    for (const line of sec.split(/\r?\n/)) {
      const triples = [...line.matchAll(tripleRe)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
      if (triples.length !== 5) continue;
      const firstIdx = line.search(/(\.\d+|\d+\.\d+)\s*\//);
      const rawName = cleanCell(line.slice(0, firstIdx));
      if (!rawName) continue;

      const meanPct = (vals: number[]) => round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100, 1);
      const all15 = triples.flat();
      rows.push({
        model: MODEL_MAP[rawName] ?? guardSnapshot(rawName),
        score: meanPct(all15),
        metrics: {
          basic: meanPct(triples.map((t) => t[0])),
          intermediate: meanPct(triples.map((t) => t[1])),
          advanced: meanPct(triples.map((t) => t[2])),
          ae: meanPct(triples[0]),
          ec: meanPct(triples[1]),
          ev: meanPct(triples[2]),
          na: meanPct(triples[3]),
          oe: meanPct(triples[4]),
        },
      });
    }

    if (rows.length < 13) throw new Error(`OpenExempt Table 1 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
