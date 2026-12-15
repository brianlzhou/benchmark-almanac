import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemini Flash 3.5': 'Gemini 3.5 Flash',
  'Gemini Pro 3.1': 'Gemini 3.1 Pro',
  'Kimi 2.6': 'Kimi K2.6',
};

const board: Leaderboard = {
  benchmark: 'age-of-llm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.24391',
  feed: 'https://arxiv.org/html/2606.24391',
  terms: 'Tables 2 and 4 from the Age of LLM paper (arXiv:2606.24391, CC BY 4.0).',
  headline: 'Points per match expressed as a percentage of the 3-point win maximum across 1v1 strategy matches.',
  stats: {
    ppm: { name: 'Points per match (0 to 3)', unit: 'score', better: 'higher' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    draws: { name: 'Draws', unit: 'count' },
    thinkTimeSec: { name: 'Average think time per half-turn', unit: 'seconds', better: 'lower' },
    avgTokens: { name: 'Average tokens per turn', unit: 'tokens', better: 'lower' },
    invalidActionRate: { name: 'Invalid action rate', unit: '%', better: 'lower' },
    costPerMatch: { name: 'Average API cost per match', unit: 'usd', better: 'lower' },
    apiRetries: { name: 'Total API retries', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.24391');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Leaderboard/i.test(t.caption));
    if (!t2) throw new Error('Age of LLM Table 2 not found');
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /API reliability/i.test(t.caption));
    const retryMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows) {
        const m = r[0]?.trim() ?? '';
        const tot = firstNum(r[4]);
        if (m && tot !== undefined && !isRefRow(m)) retryMap.set(m, tot);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const w = firstNum(r[1]);
      const l = firstNum(r[2]);
      const d = firstNum(r[3]);
      const ppm = firstNum(r[4]);
      if (ppm === undefined) continue;
      const tt = firstNum(r[5]);
      const tok = firstNum(r[6]);
      const inv = firstNum(r[7]);
      const cost = firstNum(r[8]);
      const retries = retryMap.get(raw);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((ppm / 3) * 100, 1),
        ...(cost !== undefined ? { cost } : {}),
        metrics: {
          ppm,
          ...(w !== undefined ? { wins: w } : {}),
          ...(l !== undefined ? { losses: l } : {}),
          ...(d !== undefined ? { draws: d } : {}),
          ...(tt !== undefined ? { thinkTimeSec: tt } : {}),
          ...(tok !== undefined ? { avgTokens: tok } : {}),
          ...(inv !== undefined ? { invalidActionRate: inv } : {}),
          ...(cost !== undefined ? { costPerMatch: cost } : {}),
          ...(retries !== undefined ? { apiRetries: retries } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
