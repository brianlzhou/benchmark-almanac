import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/hammoudhasan/AraLingBench';
const FEED = 'https://raw.githubusercontent.com/hammoudhasan/AraLingBench/main/README.md';

export default {
  benchmark: 'aralingbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official AraLingBench repository README (arXiv:2511.14295).',
  headline: 'Overall zero-shot Arabic linguistics MCQ accuracy (%) across Spelling, Syntax, Morphology, Grammar, and Reading Comprehension from the official AraLingBench README.',
  parts: {
    spelling: 'Spelling',
    syntax: 'Syntax',
    morphology: 'Morphology',
    grammar: 'Grammar',
    reading: 'Reading',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Spelling$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Avg$/i.test(cleanCell(g[0]?.[6] ?? '')),
    );
    if (!t) throw new Error('aralingbench: Leaderboard Snapshot table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const avg = firstNum(r[6]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const sp = firstNum(r[1]); if (sp !== undefined) metrics.spelling = sp;
      const sy = firstNum(r[2]); if (sy !== undefined) metrics.syntax = sy;
      const mo = firstNum(r[3]); if (mo !== undefined) metrics.morphology = mo;
      const gr = firstNum(r[4]); if (gr !== undefined) metrics.grammar = gr;
      const rd = firstNum(r[5]); if (rd !== undefined) metrics.reading = rd;
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length < 8) throw new Error(`aralingbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
