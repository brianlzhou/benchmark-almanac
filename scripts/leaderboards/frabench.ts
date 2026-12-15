// The source reports no overall score. The headline is the plain mean of the 8 parts, computed by this importer.
// FRABench evaluates fine-grained multimodal evaluators on held-out tasks and criteria across NLG, IU, IG and ITIG.
// Table 2 reports human-labeled FRA-OOD-H accuracies across all eight task-generalization and aspect-generalization cells.
// Two single-modality baselines (Themis and LLaVA-Critic) lack scores on the other modalities and are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.12795';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'frabench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.12795',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.12795 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen2VL-72B': 'qwen2-vl-72b-instruct',
    'Qwen2VL-7B': 'qwen2-vl-7b-instruct',
  },
  headline: 'The paper reports task and aspect generalization across four modalities without a combined average, so this is the plain mean of the eight human-labeled FRA-OOD-H accuracies from Table 2.',
  parts: {
    taskNlg: { name: 'NLG', group: 'Task generalization', unit: '%', better: 'higher' },
    taskIu: { name: 'Image understanding', group: 'Task generalization', unit: '%', better: 'higher' },
    taskIg: { name: 'Image generation', group: 'Task generalization', unit: '%', better: 'higher' },
    taskItig: { name: 'Interleaved generation', group: 'Task generalization', unit: '%', better: 'higher' },
    aspectNlg: { name: 'NLG', group: 'Aspect generalization', unit: '%', better: 'higher' },
    aspectIu: { name: 'Image understanding', group: 'Aspect generalization', unit: '%', better: 'higher' },
    aspectIg: { name: 'Image generation', group: 'Aspect generalization', unit: '%', better: 'higher' },
    aspectItig: { name: 'Interleaved generation', group: 'Aspect generalization', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1]?.includes('Task Generalization') && g[1]?.[5]?.includes('FRA-OOD-H'));
    if (!t) throw new Error('FRABench Table 2 not found');

    const cols: [string, number][] = [
      ['taskNlg', 5], ['taskIu', 6], ['taskIg', 7], ['taskItig', 8],
      ['aspectNlg', 13], ['aspectIu', 14], ['aspectIg', 15], ['aspectItig', 16],
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      let model = (r[0] ?? '').trim();
      if (!model) continue;
      if (/^Ours$/i.test(model)) model = 'UFEval';
      else if (/^Claude-3\.5$/i.test(model)) model = 'Claude 3.5 Sonnet';
      const vals = cols.map(([k, i]) => [k, num(r[i])] as const);
      if (vals.some(([, v]) => v === undefined)) continue;
      const metrics = Object.fromEntries(vals.map(([k, v]) => [k, v!]));
      const mean = vals.reduce((s, [, v]) => s + v!, 0) / vals.length;
      rows.push({
        model,
        setting: 'FRA-OOD-H (Human)',
        score: r2(mean),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
