import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2603.22499';

function pct(raw: string | undefined): number | undefined {
  const v = firstNum(raw);
  return v === undefined ? undefined : round(v * 100, 1);
}

const board: Leaderboard = {
  benchmark: 'orgforge-it',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2603.22499)',
  headline: 'Verdict F1 (%) on the 51-day synthetic enterprise insider-threat corpus (Table 3, scaled from 0 to 1)',
  parts: {
    triageF1: { name: 'Triage F1', group: 'Detection', unit: '%', better: 'higher' },
    verdictPrec: { name: 'Verdict Precision', group: 'Detection', unit: '%', better: 'higher' },
    verdictRec: { name: 'Verdict Recall', group: 'Detection', unit: '%', better: 'higher' },
    baseFp: { name: 'Baseline False-Positive Rate', group: 'Reliability', unit: '%', better: 'lower' },
  },
  aliases: {
    'Devstral 2 123B': 'devstral-2',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'DeepSeek v3.2': 'deepseek-v3-2',
    'Mistral Large 675B': 'mistral-large-3',
    'GLM-5': 'glm-5',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'Llama 4 Maverick': 'llama-4-maverick',
    'Llama 3.3 70B': 'llama-3-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 3/i.test(t.caption) && /Ten-model leaderboard/i.test(t.caption));
    if (!tbl) throw new Error('OrgForge-IT Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|Tier\s+[AB])/i.test(raw)) continue;
      const triageF1 = pct(r[1]);
      const verdictF1 = pct(r[2]);
      const baseFp = pct(r[3]);
      const verdictPrec = pct(r[4]);
      const verdictRec = pct(r[5]);
      if (verdictF1 === undefined) continue;

      // Paper does not specify Qwen3-Coder size/checkpoint (30B vs 480B vs Next)
      const model = /^Qwen3-Coder$/i.test(raw) ? 'Qwen3-Coder (variant unspecified)' : raw;
      const metrics: Record<string, number> = {};
      if (triageF1 !== undefined) metrics.triageF1 = triageF1;
      if (verdictPrec !== undefined) metrics.verdictPrec = verdictPrec;
      if (verdictRec !== undefined) metrics.verdictRec = verdictRec;
      if (baseFp !== undefined) metrics.baseFp = baseFp;

      rows.push({
        model,
        score: verdictF1,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
