import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://zitniklab.hms.harvard.edu/REL';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'rel-relational-reasoning',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static official leaderboard tables published on the Zitnik Lab REL project website (zitniklab.hms.harvard.edu/REL).',
  headline: 'Plain unweighted mean exact accuracy (%) across all seven relational binding arities (REL-A1 to REL-A7) from the official project website.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Claude Opus 4.5': 'claude-opus-4-5',
  },
  parts: {
    a1: 'REL-A1',
    a2: 'REL-A2',
    a3: 'REL-A3',
    a4: 'REL-A4',
    a5: 'REL-A5',
    a6: 'REL-A6',
    a7: 'REL-A7',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = parseHtmlTables(html);
    const tLow = tables.find((t) => /REL-A1/i.test(t[0]?.join(' ') ?? ''));
    const tHigh = tables.find((t) => /REL-A5/i.test(t[0]?.join(' ') ?? ''));
    if (!tLow || !tHigh) throw new Error('rel-relational-reasoning: arity tables not found');

    const byModel = new Map<string, Record<string, number>>();
    for (const r of tLow.slice(1)) {
      const m = (r[1] ?? '').trim();
      if (!m) continue;
      const rec: Record<string, number> = {};
      const a1 = num(r[3]); if (a1 !== undefined) rec.a1 = pct(a1);
      const a2 = num(r[4]); if (a2 !== undefined) rec.a2 = pct(a2);
      const a3 = num(r[5]); if (a3 !== undefined) rec.a3 = pct(a3);
      const a4 = num(r[6]); if (a4 !== undefined) rec.a4 = pct(a4);
      byModel.set(m, rec);
    }
    for (const r of tHigh.slice(1)) {
      const m = (r[1] ?? '').trim();
      const rec = byModel.get(m);
      if (!rec) continue;
      const a5 = num(r[3]); if (a5 !== undefined) rec.a5 = pct(a5);
      const a6 = num(r[4]); if (a6 !== undefined) rec.a6 = pct(a6);
      const a7 = num(r[5]); if (a7 !== undefined) rec.a7 = pct(a7);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const vals = [rec.a1, rec.a2, rec.a3, rec.a4, rec.a5, rec.a6, rec.a7].filter((v): v is number => v !== undefined);
      if (vals.length !== 7) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 7) * 100) / 100;
      rows.push({ model, score: mean, metrics: rec });
    }
    if (rows.length < 3) throw new Error(`rel-relational-reasoning: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
