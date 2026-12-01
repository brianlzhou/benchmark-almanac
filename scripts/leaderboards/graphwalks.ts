// GraphWalks from OpenAI's GPT-4.1 release post (Table 4). Headline score is GraphWalks BFS <128k
// F1 accuracy (%), which the post highlights as the primary GraphWalks score, with BFS >128k,
// Parents <128k, and Parents >128k kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://openai.com/index/gpt-4-1/';

const board: Leaderboard = {
  benchmark: 'graphwalks',
  static: 'paper',
  url: URL,
  feed: `${URL} (long-context GraphWalks table)`,
  terms: 'Public OpenAI release post evaluated by the benchmark creators. The almanac credits and links OpenAI.',
  headline: 'GraphWalks BFS (<128k context) accuracy (%) from the OpenAI GPT-4.1 release table, with >128k and Parents splits in parts.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'GPT-4.1 mini': 'gpt-4-1-mini',
    'GPT-4.1 nano': 'gpt-4-1-nano',
    'GPT-4o (2024-11-20)': 'gpt-4o-nov-2024',
    'GPT-4o mini': 'gpt-4o-mini',
    'OpenAI o1 (high)': 'o1',
    'OpenAI o3-mini (high)': 'o3-mini',
    'GPT-4.5': 'gpt-4-5',
  },
  parts: {
    bfsOver128k: 'BFS (>128k)',
    parentsUnder128k: 'Parents (<128k)',
    parentsOver128k: 'Parents (>128k)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl.some((r) => /Graphwalks bfs <128k/i.test(r[0]?.text ?? '')));
    if (!t) throw new Error('OpenAI GPT-4.1 page missing GraphWalks table');
    const models = t[0].slice(1).map((c) => c.text.trim());
    const findRow = (pat: RegExp) => t.find((r) => pat.test(r[0]?.text ?? ''));
    const bfsUnder = findRow(/Graphwalks bfs <128k/i);
    const bfsOver = findRow(/Graphwalks bfs >128k/i);
    const parUnder = findRow(/Graphwalks parents <128k/i);
    const parOver = findRow(/Graphwalks parents >128k/i);
    if (!bfsUnder) throw new Error('GraphWalks bfs <128k row missing');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const score = num(bfsUnder[i + 1]?.text ?? '');
      if (!model || score === undefined) continue;
      const setting = /\(high\)/i.test(model) ? 'high reasoning' : undefined;
      const metrics: Record<string, number> = {};
      const v1 = bfsOver ? num(bfsOver[i + 1]?.text ?? '') : undefined;
      const v2 = parUnder ? num(parUnder[i + 1]?.text ?? '') : undefined;
      const v3 = parOver ? num(parOver[i + 1]?.text ?? '') : undefined;
      if (v1 !== undefined) metrics.bfsOver128k = v1;
      if (v2 !== undefined) metrics.parentsUnder128k = v2;
      if (v3 !== undefined) metrics.parentsOver128k = v3;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        date: '2025-04-14',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`Expected at least 6 GraphWalks rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
