import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1476.pdf';

const MODEL_MAP: Record<string, string> = {
  'gemini-3-flash': 'Gemini 3 Flash',
  'DeepSeek-V3.2-chat': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'gqlbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1476/',
  feed: FEED,
  terms: 'Table 3 from the GQLBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average graph-query execution accuracy (%) across Cypher and Nebula ISO-GQL dialects on GQLBench (Table 3), with per-dialect execution accuracy in parts and average BLEU and edit similarity in stats.',
  parts: {
    cypherEx: { name: 'Cypher Execution Accuracy', unit: '%' },
    nebulaEx: { name: 'Nebula ISO-GQL Execution Accuracy', unit: '%' },
  },
  stats: {
    avgBleu: { name: 'Average BLEU', unit: 'score', better: 'higher' },
    avgEditSim: { name: 'Average Edit Similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Cypher\s+Nebula\s+Average\s+Cypher\s+Nebula\s+Average/, /Table 3:\s*Main results of NL2GQL/, 3500);
    const rows: LeaderboardRow[] = [];
    let isLora = false;
    for (const line of sec.split(/\r?\n/)) {
      if (/Fine-Tuned with LoRA/i.test(line)) {
        isLora = true;
        continue;
      }
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,25})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})(?:\([^)]+\))?\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})(?:\([^)]+\))?\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})(?:\([^)]+\))?\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      // Keep LoRA fine-tunes distinct so they never credit stock base models
      const model = isLora ? `${raw} (GQLBench LoRA)` : guardSnapshot(MODEL_MAP[raw] ?? raw);
      rows.push({
        model,
        score: Number(m[4]),
        metrics: {
          cypherEx: Number(m[2]),
          nebulaEx: Number(m[3]),
          avgBleu: Number(m[7]),
          avgEditSim: Number(m[10]),
        },
      });
    }
    if (rows.length < 12) throw new Error(`GQLBench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
