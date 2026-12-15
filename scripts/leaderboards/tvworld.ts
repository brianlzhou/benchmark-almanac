import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.13142';

const scenarios = ['Config', 'Display', 'Audio', 'Apps', 'Channels', 'Overall'];
const runStats: NonNullable<Leaderboard['stats']> = {};
for (const run of [1, 2, 3]) {
  for (const mode of ['Text', 'Vision']) {
    for (const scenario of scenarios) {
      runStats['run' + run + mode + scenario] = {
        name: 'TVTheseus run ' + run + ', ' + mode.toLowerCase() + '-based ' + scenario,
        unit: '%', better: 'higher',
      };
    }
  }
}

const board: Leaderboard = {
  benchmark: 'tvworld',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2601.13142)',
  headline: 'Overall interactive TV navigation Success Rate (%) across five out-of-domain scenarios on TVWorld-N (Table 3)',
  stats: runStats,
  parts: {
    textAvg: { name: 'Text-Based Avg', group: 'Instruction Modality', unit: '%', better: 'higher' },
    visionAvg: { name: 'Vision-Based Avg', group: 'Instruction Modality', unit: '%', better: 'higher' },
    config: { name: 'Config', group: 'Scenario', unit: '%', better: 'higher' },
    display: { name: 'Display', group: 'Scenario', unit: '%', better: 'higher' },
    audio: { name: 'Audio', group: 'Scenario', unit: '%', better: 'higher' },
    apps: { name: 'Apps', group: 'Scenario', unit: '%', better: 'higher' },
    channels: { name: 'Channels', group: 'Scenario', unit: '%', better: 'higher' },
    tvworldG: { name: 'TVWorld-G Grounding (Acc@0.5)', group: 'Focus Grounding', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-5 mini': 'gpt-5-mini',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'UI-Tars-1.5-7B': 'ui-tars-1-5',
    'OpenCUA-7B': 'opencua-7b',
    'GUI-Owl-7B': 'gui-owl-7b',
    'GUI-Owl-32B': 'gui-owl-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /TVWorld-N/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /TVWorld-G/i.test(t.caption));
    if (!t3) throw new Error('TVWorld Table 3 not found');

    const t10 = tables.find((t) => /^Table 10: Detailed results of 3 independent runs of TVTheseus on TVWorld-N/.test(t.caption));
    if (!t10 || t10.rows[0].slice(2).join('/') !== scenarios.join('/')) throw new Error('TVWorld Table 10 not found');
    const runs: Record<string, number> = {};
    for (const [turn, instruction, ...values] of t10.rows.slice(1)) {
      const m = turn.match(/^Turn ([123])$/);
      if (!m) continue;
      const mode = instruction === 'text-based' ? 'Text' : instruction === 'vision-based' ? 'Vision' : undefined;
      if (!mode) throw new Error('TVWorld Table 10: unknown instruction type');
      scenarios.forEach((scenario, i) => {
        const key = 'run' + m[1] + mode + scenario;
        if (key in runs || !/^\d+(?:\.\d+)?$/.test(values[i])) throw new Error('TVWorld Table 10: unexpected ' + key);
        runs[key] = Number(values[i]);
      });
    }
    if (Object.keys(runs).length !== 36) throw new Error('TVWorld Table 10: incomplete runs');

    const groundingByModel = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows) {
        const m = r[0]?.trim() ?? '';
        const acc = firstNum(r[1]);
        if (m && acc !== undefined && !/^(Model|General|PnC|RC)/i.test(m)) {
          groundingByModel.set(m, acc);
        }
      }
    }

    interface Acc {
      overall?: number;
      text?: number[];
      vision?: number[];
    }
    const byModel = new Map<string, Acc>();
    const openModels = new Set<string>();
    let openGroup = false;
    for (const r of t3.rows) {
      const name = r[0]?.trim() ?? '';
      const mode = r[1]?.trim().toLowerCase() ?? '';
      if (!mode) openGroup = name === 'General Open-source Model';
      if (!name || !/^(text-based|vision-based)$/.test(mode)) continue;
      if (openGroup) openModels.add(name);
      const scen = [2, 3, 4, 5, 6].map((i) => firstNum(r[i]));
      const overall = firstNum(r[7]);
      if (scen.some((v) => v === undefined) || overall === undefined) continue;

      if (!byModel.has(name)) byModel.set(name, {});
      const entry = byModel.get(name)!;
      entry.overall = overall;
      if (mode === 'text-based') entry.text = scen as number[];
      else entry.vision = scen as number[];
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, { overall, text, vision }] of byModel) {
      if (overall === undefined || !text || !vision) continue;
      const metrics: Record<string, number> = {
        textAvg: round(text.reduce((a, b) => a + b, 0) / 5, 1),
        visionAvg: round(vision.reduce((a, b) => a + b, 0) / 5, 1),
        config: round((text[0] + vision[0]) / 2, 1),
        display: round((text[1] + vision[1]) / 2, 1),
        audio: round((text[2] + vision[2]) / 2, 1),
        apps: round((text[3] + vision[3]) / 2, 1),
        channels: round((text[4] + vision[4]) / 2, 1),
      };
      const g = groundingByModel.get(model);
      if (g !== undefined) metrics.tvworldG = g;

      const repeated = model === 'TVTheseus (Ours)';
      if (repeated) Object.assign(metrics, runs);
      rows.push({ model, score: overall, metrics,
        ...(openModels.has(model) ? { open: true } : {}),
        ...(repeated ? { trials: 3 } : {}),
      });
    }
    return rows;
  },
};

export default board;
