import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { guardSnapshot } from '../lib/boards/np-ax4-tables.ts';

const FEED = 'https://arxiv.org/html/2605.27074';
const pins: Record<string, string> = {
  'S5.T2': '7ae723eddc29e1eb6f13',
  'S5.T3': '62aa82408d2e17fb32dc',
  'S5.T4': 'ca38e8c8695a156d9322',
  'S5.T5': '1db1d9ff6d3ebe25fb56',
};
const fields = [
  ['timing', 'Proactive Timing'], ['understanding', 'Proactive Understanding'],
  ['repeat', 'Repeated Proactiveness'], ['proactiveMonitoring', 'Proactive Monitoring'],
  ['cancel', 'Task Cancellation'], ['modify', 'Task Modification'],
  ['multi', 'Multi-task Management'], ['taskManagement', 'Proactive Task Management'],
  ['r2p', 'Reactive-to-Proactive Interaction'], ['rup', 'Reactive-under-Proactive Interaction'],
  ['rap', 'Reactive-after-Proactive Interaction'], ['interleaved', 'Interleaved Reactive-Proactive'],
];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  early: { name: 'Early triggers among timing errors', unit: '%' },
  late: { name: 'Late triggers among timing errors', unit: '%' },
  rupInstruction: { name: 'Reactive-under-Proactive with instructions', unit: '%', better: 'higher', note: 'Table 3 reports a separate instruction experiment.' },
};
for (const [i, [key, name]] of fields.entries()) {
  const group = i % 4 === 3 ? 'Pillar' : fields[4 * Math.floor(i / 4) + 3][1];
  parts[key] = { name, group, better: 'higher', unit: '%' };
  stats[key + 'Gain'] = {
    name: name + ' gain with IPI-Agent', unit: 'score',
    note: 'Table 4 gives the difference from the base model in percentage points.',
  };
  for (const [suffix, label] of [['WithoutControl', 'interaction control'], ['WithoutTiming', 'temporal gating']]) {
    stats[key + suffix] = {
      name: name + ' without ' + label, unit: 'score',
      note: 'Table 5 gives the change in percentage points from the full Qwen3-VL-8B agent.',
    };
  }
}

type Run = LeaderboardRow & { metrics: Record<string, number> };
export default {
  benchmark: 'ipibench-proactive-mllm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.27074',
  feed: FEED,
  terms: 'The IPIBench authors report the model results, timing errors, agent gains and ablation differences in Tables 2–5 of arXiv:2605.27074.',
  headline: 'The almanac averages the three pillar scores in Tables 2 and 4 with equal weight. Only models with scores for every pillar qualify.',
  harnesses: 'system',
  parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = publishedTables(await paperHtml(FEED));
    const get = (id: string) => {
      const matches = tables.filter(t => t.anchor === id && t.figureDigest === pins[id]);
      if (matches.length !== 1) throw new Error('IPIBench table changed at ' + id);
      return matches[0].rows;
    };
    const rows: Run[] = [];
    const base = new Map<string, Run>();
    function add(name: string, cells: string[], agent: boolean) {
      const metrics: Record<string, number> = {};
      const ref = base.get(name);
      if (agent !== Boolean(ref) || cells.length !== 12) throw new Error('IPIBench model alignment changed');
      const values = cells.map((s, i) => {
        const [score, gain] = s.split(' ').map(Number);
        const key = fields[i][0];
        if (!(score >= 0 && score <= 100)) throw new Error('Invalid IPIBench value');
        metrics[key] = score;
        if (ref) {
          if (!(Math.abs(score - ref.metrics[key] - gain) <= 0.011)) throw new Error('Inconsistent IPIBench gain');
          metrics[key + 'Gain'] = gain;
        }
        return score;
      });
      for (const i of [0, 4, 8]) {
        const mean = (values[i] + values[i + 1] + values[i + 2]) / 3;
        if (Math.abs(values[i + 3] - mean) > 0.01) throw new Error('Inconsistent IPIBench pillar');
      }
      const score = Math.round((values[3] + values[7] + values[11]) / 3 * 100) / 100;
      const r: Run = { model: guardSnapshot(name), score, metrics };
      if (agent) r.harness = 'IPI-Agent';
      else base.set(name, r);
      rows.push(r);
      return r;
    }
    const main = get('S5.T2');
    // Human Level is a reference. Dispider reports one pillar only.
    for (const i of [4, 5, 6, 7, 9, 10, 11, 12, 13, 15, 17]) {
      const [name, ...cells] = main[i];
      const r = add(name, cells, false);
      // The paper groups Qwen3.5-Plus with open models. Its weight status is disputed.
      if (name !== 'Qwen3.5-Plus') r.open = i > 8;
      const size = name.match(/-(\d+)B$/);
      if (size) r.params = Number(size[1]);
    }
    for (const [name, ...cells] of get('S5.T3').slice(2)) {
      const m = base.get(name)!.metrics;
      const [early, late, prior, rupInstruction] = cells.map(Number);
      if (m.rup !== prior || Math.abs(early + late - 100) > 0.01) throw new Error('Invalid IPIBench failure analysis');
      Object.assign(m, { early, late, rupInstruction });
    }
    for (const [system, ...cells] of get('S5.T4').slice(2)) {
      const name = system.match(/^IPI-Agent \(([^)]+)\)$/)?.[1];
      if (!name) throw new Error('IPIBench framework changed');
      add(name, cells, true);
    }
    const ablation = get('S5.T5');
    const qwen = rows.find(r => r.model === 'Qwen3-VL-8B' && r.harness === 'IPI-Agent')!;
    fields.forEach(([key], i) => {
      if (Number(ablation[2][i + 1]) !== qwen.metrics[key]) throw new Error('IPIBench ablation baseline changed');
      qwen.metrics[key + 'WithoutControl'] = Number(ablation[3][i + 1]);
      qwen.metrics[key + 'WithoutTiming'] = Number(ablation[4][i + 1]);
    });
    return rows;
  },
} satisfies Leaderboard;
