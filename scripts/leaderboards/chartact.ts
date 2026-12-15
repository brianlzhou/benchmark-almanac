import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.26994';

const MODEL_MAP: Record<string, string> = {
  'claude-opus-4.7': 'Claude Opus 4.7',
  'doubao-seed-2.0-pro': 'doubao-seed-2-0-pro-260215',
  'gemini-3.1-pro': 'Gemini 3.1 Pro',
  'gemma-4-31b-it': 'Gemma 4 31B',
};

const board: Leaderboard = {
  benchmark: 'chartact',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 average interactive chart task success rate (%) across Dynamic Chart and Dashboard Chart splits (full 2x1,440 benchmark for eight models and 2x300 representative subset for Claude Opus 4.7, GPT-5.5, and Gemini 3.1 Pro per Table 4).',
  aliases: {
    'doubao-seed-2-0-pro-260215': 'seed-2-0-pro',
  },
  parts: {
    dc: { name: 'Dynamic Chart', group: 'Split', unit: '%', better: 'higher' },
    db: { name: 'Dashboard Chart', group: 'Split', unit: '%', better: 'higher' },
    bar: { name: 'Bar', group: 'Chart Type', unit: '%', better: 'higher' },
    line: { name: 'Line', group: 'Chart Type', unit: '%', better: 'higher' },
    pie: { name: 'Pie', group: 'Chart Type', unit: '%', better: 'higher' },
    scatter: { name: 'Scatter', group: 'Chart Type', unit: '%', better: 'higher' },
    box: { name: 'Box', group: 'Chart Type', unit: '%', better: 'higher' },
    heatmap: { name: 'Heatmap', group: 'Chart Type', unit: '%', better: 'higher' },
    other: { name: 'Other', group: 'Chart Type', unit: '%', better: 'higher' },
  },
  stats: {
    dashboardDrop: { name: 'Dashboard success rate drop', unit: 'score', note: 'Published drop in percentage points from Dynamic Chart to Dashboard Chart.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('chartact: Table 2 not found');

    const out: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source models$/i.test(heading)) open = true;
        else if (/^Proprietary models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw;
      const metrics: Record<string, number> = {};
      // The published drop can differ from subtraction of the rounded split scores.
      if (t2.rows[1]?.[4] === 'Drop' && /^[+-]?\d+(?:\.\d+)?$/.test(r[4])) metrics.dashboardDrop = Number(r[4]);
      const cols: [string, number][] = [
        ['dc', 1], ['db', 2], ['bar', 5], ['line', 6], ['pie', 7],
        ['scatter', 8], ['box', 9], ['heatmap', 10], ['other', 11],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = v;
      }

      out.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
