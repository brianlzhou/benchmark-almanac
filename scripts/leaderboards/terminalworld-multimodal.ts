// TerminalWorld Multimodal (Terminal World Labs).
// Static HTML leaderboard reporting Overall pass rate (%) across 200 hard visual terminal tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://terminalworld.ai/multimodal';

const board: Leaderboard = {
  benchmark: 'terminalworld-multimodal',
  url: `${URL}#leaderboard`,
  feed: `${URL} (static HTML leaderboard table)`,
  terms: 'Public benchmark leaderboard published by Terminal World Labs; robots.txt allows /.',
  harnesses: 'system',
  stats: {
    solved: { name: 'Tasks solved', unit: 'count', better: 'higher', note: 'Number of the 200 hard tasks solved.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find(
      (rows) => rows[0]?.some((c) => c.text === 'Model') && rows[0]?.some((c) => c.text === 'Overall'),
    );
    if (!t) throw new Error('TerminalWorld Multimodal leaderboard table not found');
    const head = t[0].map((c) => c.text);
    const iModel = head.indexOf('Model');
    const iHarness = head.indexOf('Harness');
    const iScore = head.indexOf('Overall');
    const iSolved = head.indexOf('Solved');
    const iCost = head.findIndex((h) => /Cost/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const span = r[iModel]?.html.match(/<span[^>]*font-semibold[^>]*>([\s\S]*?)<\/span>/i);
      const rawModel = span ? text(span[1]) : r[iModel]?.text.trim();
      const score = num(r[iScore]?.text);
      if (!rawModel || score === undefined) continue;
      const harness = iHarness >= 0 ? r[iHarness]?.text.trim() || undefined : undefined;
      const solved = iSolved >= 0 ? num(r[iSolved]?.text) : undefined;
      const cost = iCost >= 0 ? num(r[iCost]?.text) : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(harness ? { harness } : {}),
        ...(cost !== undefined && cost > 0 ? { cost } : {}),
        ...(solved !== undefined ? { metrics: { solved } } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`TerminalWorld Multimodal has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
