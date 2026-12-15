import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1003.pdf';

// Table 2 and Table 7 explicitly give model types and release dates (Kimi K2 Jul 2025, DeepSeek R1 Jan 2025).
const MODEL_MAP: Record<string, string> = {
  'GPT 5.2': 'GPT-5.2',
  'GLM 4.7': 'GLM-4.7',
  'Kimi K2': 'Kimi K2 (Jul 2025)',
  'DeepSeek R1': 'DeepSeek-R1 (Jan 2025)',
  'QwQ 32B': 'QwQ-32B',
  'Qwen 2.5 32B': 'Qwen2.5-32B-Instruct',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'recite',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1003/',
  feed: FEED,
  terms: 'Table 3 from the ReCITE ACL 2026 paper (2026.acl-long.1003, ACL Anthology, CC BY 4.0).',
  aliases: {
    'Kimi K2 (Jul 2025)': 'kimi-k2-jul-2025',
    'DeepSeek-R1 (Jan 2025)': 'deepseek-r1',
  },
  stats: {
    nodePrec: { name: 'Node Precision', unit: 'score', better: 'higher' },
    nodeRec: { name: 'Node Recall', unit: 'score', better: 'higher' },
    edgePrec: { name: 'Edge Precision', unit: 'score', better: 'higher' },
    edgeRec: { name: 'Edge Recall', unit: 'score', better: 'higher' },
    shd: { name: 'Structural Hamming Distance (SHD)', unit: 'score', better: 'lower' },
    normShd: { name: 'Normalized SHD', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Node Precision\s*\(↑\)\s+Node Recall/, /Table 3:\s*Comparison of different models/i, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const pairs = [...line.matchAll(/(\d+\.\d+)\s*±\s*\d+\.\d+/g)].map((m) => Number(m[1]));
      if (pairs.length !== 7) continue;
      const firstIdx = line.search(/\d+\.\d+\s*±/);
      const rawName = cleanCell(line.slice(0, firstIdx));
      if (!rawName) continue;
      const [nodePrec, nodeRec, edgePrec, edgeRec, f1, shd, normShd] = pairs;
      rows.push({
        model: MODEL_MAP[rawName] ?? rawName,
        setting: 'Zero-shot',
        score: round(f1, 3),
        metrics: {
          nodePrec: round(nodePrec, 3),
          nodeRec: round(nodeRec, 3),
          edgePrec: round(edgePrec, 3),
          edgeRec: round(edgeRec, 3),
          shd: round(shd, 1),
          normShd: round(normShd, 3),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`recite: expected 10 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
