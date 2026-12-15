import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://quantiphy.stanford.edu/';

export default {
  benchmark: 'quantiphy',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official Stanford QuantiPhy project leaderboard (arXiv:2512.19526).',
  headline: 'Overall average kinematic estimation accuracy (%) across 2S, 2D, 3S, and 3D categories from the official Stanford QuantiPhy leaderboard.',
  parts: {
    kin2s: '2S (2D Static)',
    kin2d: '2D (2D Dynamic)',
    kin3s: '3S (3D Static)',
    kin3d: '3D (3D Dynamic)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 12 && /^Models$/i.test(g[0]?.[0] ?? '') && /Kinematic Categories/i.test(g[0]?.[3] ?? '') && /Avg/i.test(g[0]?.[4] ?? ''),
    );
    if (!t) throw new Error('quantiphy: main leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 8) continue;
      const raw = cleanCell(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const rel = cleanCell(r[2] ?? '');
      let model = raw.replace(/^ChatGPT-/i, 'GPT-');
      let setting: string | undefined;
      if (/^Grok 4\.1 \(Fast Reasoning\)$/i.test(model)) { model = 'Grok 4.1 Fast'; setting = 'reasoning'; }
      else if (/^Gemini-2\.5 Pro$/i.test(model) && /2025\/03/.test(rel)) model = 'Gemini 2.5 Pro (Mar 2025)';
      else if (/^Gemini-2\.5 Flash$/i.test(model) && /2025\/03/.test(rel)) model = 'Gemini 2.5 Flash (Mar 2025)';
      else model = guardSnapshot(model);
      const avg = firstNum(r[7]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const k2s = firstNum(r[3]); if (k2s !== undefined) metrics.kin2s = k2s;
      const k2d = firstNum(r[4]); if (k2d !== undefined) metrics.kin2d = k2d;
      const k3s = firstNum(r[5]); if (k3s !== undefined) metrics.kin3s = k3s;
      const k3d = firstNum(r[6]); if (k3d !== undefined) metrics.kin3d = k3d;
      rows.push({ model, ...(setting ? { setting } : {}), score: avg, metrics });
    }
    if (rows.length < 12) throw new Error(`quantiphy: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
