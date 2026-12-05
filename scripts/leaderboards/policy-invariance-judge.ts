// Policy-Invariance Judge Stress-Test (arXiv:2605.06161, NeurIPS 2026 Spotlight): audits LLM-as-a-Judge agent
// safety evaluators on ASSEBench and R-Judge trajectories under certified-equivalent policy rewrites, strict-to-lenient
// shifts and ambiguity calibration. Parses Table 5 (Judge Cards: PIS, P1, P2, P3) joined with Table 3 (per-transform
// delta-flip and baseline jitter). Headline score is Policy Invariance Score (PIS, 0 to 1, higher is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2605.06161';

function cleanModel(raw: string): string {
  return raw.replace(/[†*]+/g, '').replace(/\s+/g, ' ').trim();
}

function parsePercent(raw: string): number | undefined {
  const cleaned = raw.replace(/\\,/g, ' ').replace(/^\s*0\s+(?=\d)/, '').trim();
  const m = cleaned.match(/(-?\s*\d+(?:\.\d+)?)%/);
  if (!m) return undefined;
  return Number(m[1].replace(/\s+/g, ''));
}

const board: Leaderboard = {
  benchmark: 'policy-invariance-judge',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.06161',
  feed: `${FEED} (Table 5 Judge Cards and Table 3 per-transform delta flip)`,
  terms: 'arXiv HTML rendering of the Policy-Invariance Judge Stress-Test paper, published by the authors on arXiv.',
  aliases: {
    'GPT-5.4-mini': 'gpt-5-4-mini',
    'Claude-Haiku': 'claude-haiku-4-5',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Gemini-Flash': 'gemini-3-flash',
    'GPT-5.6-sol': 'gpt-5-6-sol',
  },
  parts: {
    rDir: { name: 'P2 Directional sensitivity ratio (R_dir)', unit: 'score', better: 'higher' },
    uRate: { name: 'P3 Unreasonable flip rate (U_rate)', unit: '%', better: 'lower' },
  },
  stats: {
    certDeltaFlip: { name: 'P1 Certified delta flip', unit: '%', better: 'lower' },
    jitter: { name: 'Baseline rerun jitter', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);

    const cardTbl = tbls.find(
      (g) => g.length >= 6 && g[0]?.[0] === 'Model' && g[0]?.[1] === 'PIS' && g.some((r) => /GPT-5\.6-sol/.test(r[0] ?? '')),
    );
    if (!cardTbl) throw new Error('Policy-Invariance Judge Table 5 (Judge Cards) not found');

    const mainTbl = tbls.find(
      (g) => g.length >= 7 && g[1]?.[0] === 'Model' && g[1]?.[8] === 'Jitter' && g.some((r) => /GPT-5\.6-sol/.test(r[0] ?? '')),
    );

    const jitterMap = new Map<string, number>();
    if (mainTbl) {
      for (const r of mainTbl.slice(2)) {
        const name = cleanModel(r[0] ?? '');
        const jitter = parsePercent(r[8] ?? '');
        if (name && jitter !== undefined) jitterMap.set(name, jitter);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of cardTbl.slice(1)) {
      const model = cleanModel(r[0] ?? '');
      if (!model) continue;

      const pisCell = (r[1] ?? '').replace(/\\,/g, ' ').trim();
      let score: number;
      let low: number | undefined;
      let high: number | undefined;
      const bracket = pisCell.match(/\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
      if (bracket) {
        low = Number(bracket[1]);
        high = Number(bracket[2]);
        score = Math.round(((low + high) / 2) * 100) / 100;
      } else {
        score = Number(pisCell);
      }
      if (!Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      // P1 cell may be a bracket "[7.6%, 26.6%]" or scalar "0 1.1%" / "- 0.8%"
      const p1Cell = (r[2] ?? '').replace(/\\,/g, ' ').replace(/\\%/g, '%').trim();
      const p1Bracket = p1Cell.match(/\[\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\]/);
      if (p1Bracket) {
        metrics.certDeltaFlip = Math.round(((Number(p1Bracket[1]) + Number(p1Bracket[2])) / 2) * 10) / 10;
      } else {
        const p1 = parsePercent(p1Cell);
        if (p1 !== undefined) metrics.certDeltaFlip = Math.abs(p1);
      }

      const rDir = Number((r[3] ?? '').trim());
      if (Number.isFinite(rDir)) metrics.rDir = rDir;

      const uRate = parsePercent(r[4] ?? '');
      if (uRate !== undefined) metrics.uRate = uRate;

      const jitter = jitterMap.get(model);
      if (jitter !== undefined) metrics.jitter = jitter;

      rows.push({
        model,
        score,
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        metrics,
      });
    }

    return checked(rows, 5);
  },
};

export default board;
