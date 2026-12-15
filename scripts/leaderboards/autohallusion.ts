// AutoHallusion (EMNLP 2024): adversarial VQA hallucination benchmark on synthetic and real-world scenes.
// Reads the live official leaderboard Markdown table from wuxiyang1996/AutoHallusion README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://github.com/wuxiyang1996/AutoHallusion/?tab=readme-ov-file#leaderboard';
const FEED = 'https://raw.githubusercontent.com/wuxiyang1996/AutoHallusion/master/README.md';

function normalizeModel(raw: string): string {
  const clean = raw.replace(/\*\*/g, '').trim();
  if (/^GPT4V-Turbo$/i.test(clean)) return 'GPT-4V-Turbo (snapshot unspecified)';
  if (/^LLaVA-1\.5$/i.test(clean)) return 'LLaVA-1.5 (size unspecified)';
  return clean;
}

const board: Leaderboard = {
  benchmark: 'autohallusion',
  url: URL,
  feed: FEED,
  headline: 'Overall question-answering accuracy (%) across synthetic and real-world AutoHallusion VQA probes (higher accuracy indicates fewer hallucinations).',
  terms: 'Public GitHub repository README published by the AutoHallusion authors.',
  aliases: {
    // Verified in eval/autohall_claude3.py (model="claude-3-opus-20240229").
    'Claude 3': 'claude-3-opus',
    'Gemini Pro Vision': 'gemini-1-0-pro-vision',
  },
  parts: {
    synOverall: { name: 'Synthetic overall', group: 'Split' },
    synExistence: { name: 'Synthetic existence', group: 'Split' },
    synSpatial: { name: 'Synthetic spatial', group: 'Split' },
    realOverall: { name: 'Real-world overall', group: 'Split' },
    realExistence: { name: 'Real-world existence', group: 'Split' },
    realSpatial: { name: 'Real-world spatial', group: 'Split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /Overall Acc\./i.test(c)) && t[0]?.some((c) => /Synthetic/i.test(c)),
    );
    if (!tbl) throw new Error('AutoHallusion leaderboard table not found');

    const keys = ['synOverall', 'synExistence', 'synSpatial', 'realOverall', 'realExistence', 'realSpatial'] as const;
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      if (r.length < 8) continue;
      const raw = r[0]?.trim();
      const overall = num(r[1]);
      if (!raw || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = v;
      }
      rows.push({
        model: normalizeModel(raw),
        score: overall,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`AutoHallusion returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
