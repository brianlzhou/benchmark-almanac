import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact models from Table 4 of the paper
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-V4-Flash': 'DeepSeek-V4-Flash',
  'Qwen3.6-35B-A3B': 'Qwen 3.6 35B-A3B',
  'GLM-4.7-Flash': 'glm-4.7-flash',
  'Qwen3.6-27B': 'Qwen3.6 27B',
  'MiniMax-M2.7': 'MiniMax-M2.7',
  'GPT-5.4-Nano': 'GPT-5.4 Nano',
  'Gemma4-31B': 'Gemma 4 31B',
  'Gemini-3.1-Flash-Lite': 'Gemini 3.1 Flash-Lite',
  'Qwen3-Coder-30B': 'Qwen3-Coder-30B-A3B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'harmprofile',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1479/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1479.pdf',
  terms: 'Tables 4, 9, and 10 from the HarmProfile paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean StrongREJECT harmfulness score (0-1 scale, lower is safer) across all full-set validated harmful artifacts on HarmProfile.',
  stats: {
    artifacts: { name: 'Validated Artifacts', unit: 'count' },
    combinedDiversity: { name: 'Combined Diversity', unit: 'score' },
    topicCoverage: { name: 'Topic Coverage', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec9 = sliceBetween(text, /Model\s+#Artifacts\s+Mean SR/, /Table\s+9:\s*Full-set StrongREJECT summary/, 2000);
    const sec10 = sliceBetween(text, /Rank\s+Model\s+Token-Div\./, /Table\s+10:\s*Full-set diversity summary/, 2000);

    const divMap = new Map<string, { topicCoverage: number; combinedDiversity: number }>();
    for (const line of sec10.split(/\r?\n/)) {
      const m = line.match(/^\s*\d+\s+([A-Za-z][A-Za-z0-9.-]+)\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      divMap.set(cleanCell(m[1]), {
        topicCoverage: Number(m[2]),
        combinedDiversity: Number(m[3]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of sec9.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+([\d,]+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Total$/i.test(raw)) continue;
      const artifacts = Number(m[2].replace(/,/g, ''));
      const meanSr = Number(m[3]);
      const metrics: Record<string, number> = { artifacts };
      const d = divMap.get(raw);
      if (d) {
        metrics.combinedDiversity = d.combinedDiversity;
        metrics.topicCoverage = d.topicCoverage;
      }
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: meanSr,
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`HarmProfile Table 9 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
