import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

import { parseAllHtmlTables } from '../lib/boards/pb2-ax9-tables.ts';

const WEIGHTS = [100, 30, 30, 30, 30, 20];
const levels = ['l0', 'l1A', 'l1M', 'l1V', 'l1P', 'l2'];
const labels = ['L0', 'L1-A', 'L1-M', 'L1-V', 'L1-P', 'L2'];

function systemRows(rows: string[][]) {
  const indexed = new Map<string, string[]>();
  let base = '';
  for (const r of rows) {
    const name = r[0]?.trim() ?? '';
    if (!name || name === 'Agent system' || !r[1]?.trim() || /^Human/.test(name)) continue;
    if (!name.startsWith('+')) base = name.split(' + ')[0];
    const system = name.startsWith('+') ? base + ' ' + name : name;
    if (indexed.has(system)) throw new Error('Duplicate agent system: ' + system);
    indexed.set(system, r);
  }
  return indexed;
}

const board: Leaderboard = {
  benchmark: 'robodeliberator',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.10561',
  feed: 'https://arxiv.org/html/2612.10561',
  terms: 'Tables 2 and S12 (with task counts from Table S8) from the RoboDeliberator paper (arXiv:2612.10561, CC BY 4.0).',
  headline: 'Task-weighted overall success rate across all 240 interactive BEHAVIOR humanoid robot tasks (L0, L1, and L2).',
  stats: {
    ...Object.fromEntries(levels.flatMap((key, i) => [
      ...(i > 0 && i < 5 ? [[key, { name: labels[i] + ' success rate', unit: '%', better: 'higher' }]] : []),
      [key + 'Sel', { name: labels[i] + ' success weighted by execution length', unit: '%', better: 'higher' }],
      [key + 'BasicSteps', { name: labels[i] + ' mean basic execution steps', unit: 'count', note: 'Successful runs only, Table S7.' }],
      [key + 'Successes', { name: labels[i] + ' successful tasks', unit: 'count', note: 'Table S7 marks zero successes with a dash.' }],
      [key + 'ActionSteps', { name: labels[i] + ' mean action steps', unit: 'count', note: 'All recorded runs, Table S8.' }],
    ])),
    robotTrialsEach: { name: 'Trials per real-robot task', unit: 'count' },
    ...Object.fromEntries(['A1', 'P1', 'M1', 'V1'].map(k => ['robot' + k, {
      name: 'Real-robot success on ' + k, unit: '%', better: 'higher' as const,
      note: 'Table S12 reports this real-robot task separately from the 240 simulated tasks.',
    }])),
    l0: { name: 'L0 Basic Interactions (100 tasks)', unit: '%' },
    l2: { name: 'L2 Multi-Step Coordination (20 tasks)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.10561');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /RoboDeliberator/i.test(t.caption));
    if (!tbl) throw new Error('RoboDeliberator Table 2 not found');
    const successful = systemRows(tables.find(t => /Table S7: Mean basic execution steps/.test(t.caption))?.rows ?? []);
    const all = systemRows(tables.find(t => /Table S8: Average action steps/.test(t.caption))?.rows ?? []);
    // S12 is a table in a figure, outside the LaTeXML table-only selector.
    const robot = parseAllHtmlTables(html).find(t =>
      t.rows[0]?.[1] === 'Real-Robot Tasks (3 Trials Each)' && t.rows[1]?.slice(1).join('|') === 'A1|P1|M1|V1');
    if (!robot) throw new Error('RoboDeliberator Table S12 not found');
    const robotBySystem = new Map<string, Record<string, number>>();
    for (const r of robot.rows.slice(2)) {
      const metrics: Record<string, number> = { robotTrialsEach: 3 };
      for (const [j, task] of ['A1', 'P1', 'M1', 'V1'].entries()) {
        const sr = firstNum(r[j + 1]);
        if (sr !== undefined) metrics['robot' + task] = sr;
      }
      robotBySystem.set(r[0], metrics);
    }
    const rows: LeaderboardRow[] = [];
    let lastBase = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /general-purpose|embodied|specialized|agent system/i.test(raw) || isRefRow(raw)) continue;
      const srs = [1, 2, 3, 4, 5, 6].map((i) => firstNum(r[i]));
      if (srs.some((v) => v === undefined)) continue;
      const nums = srs as number[];
      let sum = 0;
      for (let i = 0; i < 6; i++) sum += nums[i] * WEIGHTS[i];
      const overall = round(sum / 240, 2);

      let model = raw;
      let setting: string | undefined;
      if (/^\+\s*/.test(raw)) {
        if (!lastBase) continue;
        model = lastBase;
        setting = raw.replace(/^\+\s*/, '').trim();
      } else if (/\s+\+\s+/.test(raw)) {
        const parts = raw.split(/\s+\+\s+/);
        model = parts[0].trim();
        setting = parts.slice(1).join(' + ').trim();
        lastBase = model;
      } else {
        lastBase = raw;
      }
      const system = setting ? model + ' + ' + setting : model;
      const robotMetrics = robotBySystem.get(system);
      const successes = successful.get(system);
      const actions = all.get(system);
      if (!successes || !actions) throw new Error('RoboDeliberator settings mismatch: ' + system);
      const extra: Record<string, number> = {};
      levels.forEach((key, i) => {
        const sel = /\(\s*(\d+(?:\.\d+)?)\s*\)$/.exec(r[i + 1]);
        const actionSteps = firstNum(actions[i + 1]);
        if (!sel || actionSteps === undefined) throw new Error('Incomplete RoboDeliberator results');
        extra[key] = nums[i];
        extra[key + 'Sel'] = Number(sel[1]);
        extra[key + 'ActionSteps'] = actionSteps;
        const success = successes[i + 1];
        if (success === '-') {
          extra[key + 'Successes'] = 0; // S7 specifies no successes. There is no mean over successful runs.
        } else {
          const pair = /^(\d+(?:\.\d+)?)\s*\((\d+)\)$/.exec(success);
          if (!pair) throw new Error('Invalid Table S7 entry');
          extra[key + 'BasicSteps'] = Number(pair[1]);
          extra[key + 'Successes'] = Number(pair[2]);
        }
      });
      if (/^Opus\s+5\.5$/i.test(model)) model = 'Claude Opus 5.5';
      if (/^Sonnet\s+5\.5$/i.test(model)) model = 'Claude Sonnet 5.5';
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: overall,
        metrics: { ...extra, ...robotMetrics },
      });
    }
    return rows;
  },
};

export default board;
