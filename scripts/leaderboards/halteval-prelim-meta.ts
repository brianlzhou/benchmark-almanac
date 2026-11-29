import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2510.02387';

const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'halteval-prelim-meta',
  url: 'https://arxiv.org/abs/2510.02387',
  feed: FEED,
  static: 'paper',
  terms: 'Evaluation table published in the Code World Model (CWM) paper on arXiv (2510.02387).',
  headline: 'Pass@1 termination judgment accuracy (%) on the 230 Python programs in HaltEval-prelim across Direct, CoT and Reasoning prompting settings (Table 10).',
  aliases: {
    CWM: 'cwm',
    'Llama-3-70B': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);
    const tbl = ts.find(
      (t) =>
        t.length >= 3 &&
        t[0]?.some((c) => /^CWM$/i.test(c.text)) &&
        t[0]?.some((c) => /^Qwen3-32B$/i.test(c.text)) &&
        t[2]?.some((c) => /^pass@1$/i.test(c.text)),
    );
    if (!tbl) throw new Error('HaltEval-prelim Table 10 not found');

    const headerModels = tbl[0];
    const subSettings = tbl[1];
    const scoreRow = tbl[2];

    // Table 10 layout:
    // R0: | | Constant | CWM (colspan=3) | Qwen3-32B (colspan=3) | Llama-3-70B (colspan=2)
    // R1: | | T | Direct | CoT | Reasoning | Direct | CoT | Reasoning | Direct | CoT
    // R2: pass@1 | | 0.5 | 0.37 | 0.55 | 0.94 | 0.49 | 0.68 | 0.94 | 0.43 | 0.48
    const expandedModels: string[] = [];
    for (const cell of headerModels) {
      const span = Number(cell.attrs.colspan ?? 1) || 1;
      for (let k = 0; k < span; k++) expandedModels.push(cell.text.trim());
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < scoreRow.length; i++) {
      const model = expandedModels[i] ?? '';
      const setting = subSettings[i]?.text.trim() ?? '';
      if (!model || /^Constant$/i.test(model)) continue;
      const v = num(scoreRow[i].text);
      if (v === undefined) continue;
      const row: LeaderboardRow = { model, score: r2(v * 100) };
      if (setting) row.setting = setting;
      rows.push(row);
    }
    return rows;
  },
};

export default board;
