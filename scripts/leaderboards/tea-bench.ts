import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.18700';

const PART_KEYS = ['diversity', 'fluency', 'humanoid', 'information', 'effectiveness'] as const;

export default {
  benchmark: 'tea-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TEA-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'TEA-Bench average TEA score (%) across diversity, fluency, humanoid quality, information, and effectiveness with and without external tools from Table 1, with factuality and hallucination metrics in stats.',
  parts: {
    diversity: 'Diversity',
    fluency: 'Fluency',
    humanoid: 'Humanoid',
    information: 'Information',
    effectiveness: 'Effectiveness',
  },
  stats: {
    factuality: { name: 'Factuality', unit: '%', better: 'higher' },
    hallucination: { name: 'Hallucination', unit: '%', better: 'lower' },
    hallucinationRate: { name: 'Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find((x) => /Table 1\b/i.test(x.caption) && /TEA-Bench/i.test(x.caption));
    if (!t) throw new Error('tea-bench: Table 1 not found');
    const rows: LeaderboardRow[] = [];
    let curSetting = '';
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^(?:without tool|with tool)$/i.test(raw)) {
        curSetting = raw.toLowerCase();
        continue;
      }
      if (isRefRow(raw)) continue;
      const avg = firstNum(r[6]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
      }
      const fact = firstNum(r[7]); if (fact !== undefined) metrics.factuality = round(fact, 2);
      const hal = firstNum(r[8]); if (hal !== undefined) metrics.hallucination = round(hal, 2);
      const halR = firstNum(r[9]); if (halR !== undefined) metrics.hallucinationRate = round(halR, 2);
      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        ...(curSetting ? { setting: curSetting } : {}),
        metrics,
      });
    }
    if (rows.length < 18) throw new Error(`tea-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
