import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  cosmos: 'Cosmos-Predict2.5',
};

const board: Leaderboard = {
  benchmark: 'robowm-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.19092',
  feed: 'https://arxiv.org/html/2604.19092',
  terms: 'Table 1 from the RoboWM-Bench paper (arXiv:2604.19092, CC BY 4.0).',
  headline: 'Mean task-level embodied execution success rate (%) across all 16 manipulation tasks (8 human-hand and 8 robotic tasks) for models evaluated on both suites.',
  parts: {
    human: 'Human-Hand Tasks',
    robot: 'Robotic Tasks',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.19092');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Embodied execution success rates/i.test(x.caption));
    if (!t) throw new Error('RoboWM-Bench Table 1 not found');

    const byModel = new Map<string, { human?: number; robot?: number }>();
    let section: 'human' | 'robot' | 'other' = 'other';

    for (const r of t.rows) {
      const joined = r.join(' ');
      if (/Human\s*\(Task Level\)/i.test(joined)) {
        section = 'human';
        continue;
      }
      if (/Robot\s*\(Task Level\)/i.test(joined)) {
        section = 'robot';
        continue;
      }
      if (/Step Level/i.test(joined)) {
        section = 'other';
        continue;
      }
      if (section === 'other') continue;
      const name = r[0]?.trim() ?? '';
      if (!name || /^Method$/i.test(name) || isRefRow(name)) continue;
      const vals = r.slice(1, 9).map((c) => firstNum(c));
      if (vals.length !== 8 || vals.some((v) => v === undefined)) continue;
      const mean = (vals as number[]).reduce((a, b) => a + b, 0) / 8;
      const entry = byModel.get(name) ?? {};
      entry[section] = mean;
      byModel.set(name, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawName, v] of byModel) {
      if (v.human === undefined || v.robot === undefined) continue;
      const model = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      rows.push({
        model,
        score: round((v.human + v.robot) / 2, 2),
        metrics: {
          human: round(v.human, 2),
          robot: round(v.robot, 2),
        },
      });
    }
    return rows;
  },
};

export default board;
