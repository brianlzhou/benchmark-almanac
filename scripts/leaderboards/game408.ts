// Game408 evaluates multimodal agents on 408 narrative game checkpoints across 54 games.
// Table 2 reports overall task completion Score (%), Efficiency, average time per step and action/reasoning quality metrics for 15 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.35460';

function parseParams(s: string | undefined): number | undefined {
  const m = s?.trim().match(/^(\d+(?:\.\d+)?)B$/i);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'game408',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.35460',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.35460 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3-VL-Instruct-32B': 'qwen3-vl-32b-instruct',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'UI-TARS-1.5-7B': 'ui-tars-1-5',
  },
  stats: {
    efficiency: { name: 'Action efficiency', unit: '%', better: 'higher' },
    timeSeconds: { name: 'Average step time', unit: 'seconds', better: 'lower' },
    actionSelection: { name: 'Action selection', unit: '%', better: 'higher' },
    targetGrounding: { name: 'Target grounding', unit: '%', better: 'higher' },
    logicValid: { name: 'Logic validity', unit: '%', better: 'higher' },
    trajConsist: { name: 'Trajectory consistency', unit: '%', better: 'higher' },
    clueUse: { name: 'Clue usage', unit: '%', better: 'higher' },
    memRecall: { name: 'Memory recall', unit: '%', better: 'higher' },
    actionJudge: { name: 'Action judgment', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Models' && g[0]?.[2] === 'Score' && g[1]?.[5] === 'Action Selection');
    if (!t) throw new Error('Game408 Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      let model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').replace(/\s*\(Ours\)/i, '').trim();
      const score = num(r[2]);
      if (!model || /^Human\b/i.test(model) || score === undefined) continue;
      const size = (r[1] ?? '').trim();
      const params = parseParams(size);
      if (params !== undefined && !model.toLowerCase().includes(size.toLowerCase())) {
        model = `${model}-${size}`;
      }
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['efficiency', 3], ['timeSeconds', 4], ['actionSelection', 5], ['targetGrounding', 6],
        ['logicValid', 7], ['trajConsist', 8], ['clueUse', 9], ['memRecall', 10], ['actionJudge', 11],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model,
        score,
        ...(params !== undefined ? { params } : {}),
        metrics,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
