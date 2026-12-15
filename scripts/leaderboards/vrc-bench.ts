import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://mbzuai-oryx.github.io/LlamaV-o1/';

export default {
  benchmark: 'vrc-bench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the LlamaV-o1 / VRC-Bench project page (arXiv:2501.06186, ACL 2025).',
  headline: 'VRC-Bench step-level visual reasoning accuracy (0 to 100, higher is better) from the official project page leaderboard.',
  stats: {
    finalAnswerAccuracy: { name: 'Final answer accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /steps accuracy/i.test((g[0] ?? []).join(' ')) && /final answer accuracy/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('vrc-bench: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 5) continue;
      const finalAns = firstNum(r[r.length - 1]);
      const stepsAcc = firstNum(r[r.length - 2]);
      const name = cleanCell(r[r.length - 4] ?? '').replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (!name || isRefRow(name) || stepsAcc === undefined) continue;
      const metrics: Record<string, number> = {};
      if (finalAns !== undefined) metrics.finalAnswerAccuracy = round(finalAns, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(stepsAcc, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`vrc-bench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
