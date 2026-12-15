import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.659.pdf';

// Exact judge identities from Section 4 and Appendix O of the AgentJudgeBench EMNLP 2026 paper.
// Gemini-2.5-Pro has no snapshot date specified and stays guarded.
const JUDGE_MAP: Record<string, string> = {
  OSS20: 'gpt-oss-20b',
  QwQ32: 'QwQ-32B',
  OSS120: 'gpt-oss-120b',
  ClS4: 'Claude Sonnet 4.5',
  Gem: 'Gemini 2.5 Pro (snapshot unspecified)',
  GPT5: 'GPT-5.4',
  Prom2: 'Prometheus-2',
};

const board: Leaderboard = {
  benchmark: 'agentjudgebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.659/',
  feed: FEED,
  terms: 'Table 2 from the AgentJudgeBench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean LLM-judge alignment (%) with the programmatic reference across all five generators, three difficulty tiers, and both with-GT and without-GT settings (Table 2).',
  parts: {
    withGt: { name: 'With Ground Truth', group: 'Condition', unit: '%' },
    withoutGt: { name: 'Without Ground Truth', group: 'Condition', unit: '%' },
    easy: { name: 'Easy', group: 'Difficulty', unit: '%' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Gen\.\s+Judge\s+GT\s+No GT\s+GT\s+No GT\s+GT\s+No GT/, /Table 2:\s*LLM[–-]judge alignment/, 6000);
    const byJudge = new Map<string, number[][]>();

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b(OSS20|QwQ32|OSS120|ClS4|Gem|GPT5|Prom2)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const code = m[1];
      const vals = m.slice(2, 8).map(Number);
      const list = byJudge.get(code) ?? [];
      list.push(vals);
      byJudge.set(code, list);
    }

    const rows: LeaderboardRow[] = [];
    for (const [code, grids] of byJudge) {
      if (grids.length !== 5) throw new Error(`AgentJudgeBench incomplete generator count for ${code}: ${grids.length}`);
      const meanCols = (idxs: number[]) => {
        const vals = grids.flatMap((g) => idxs.map((i) => g[i]));
        return round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      };
      rows.push({
        model: JUDGE_MAP[code],
        score: meanCols([0, 1, 2, 3, 4, 5]),
        metrics: {
          withGt: meanCols([0, 2, 4]),
          withoutGt: meanCols([1, 3, 5]),
          easy: meanCols([0, 1]),
          medium: meanCols([2, 3]),
          hard: meanCols([4, 5]),
        },
      });
    }
    if (rows.length < 7) throw new Error(`AgentJudgeBench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
