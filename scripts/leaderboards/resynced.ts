// ReSyncED (arXiv:2008.10010, Table 2): real-world lip-sync evaluation across Dubbed, Random, and TTS
// video types, reporting mean Lip-Sync Error Confidence (LSE-C, higher is better) with LSE-D, FID, and human ratings in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2008.10010';
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanMethod(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

const board: Leaderboard = {
  benchmark: 'resynced',
  static: 'paper',
  url: 'https://arxiv.org/abs/2008.10010',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Lip-Sync Error Confidence (LSE-C, higher is better) across Dubbed, Random, and TTS video classes, Table 2.',
  parts: {
    dubbed: 'Dubbed LSE-C',
    random: 'Random LSE-C',
    tts: 'TTS LSE-C',
  },
  stats: {
    lseD: { name: 'Mean LSE-D (distance)', unit: 'score', better: 'lower' },
    fid: { name: 'Mean FID', unit: 'score', better: 'lower' },
    overallExperience: { name: 'Mean human overall experience (1 to 5)', unit: 'score', better: 'higher' },
    preference: { name: 'Mean human preference', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 15 && /LSE-D/i.test(t[0]?.join(' ') ?? '') && /Preference/i.test(t[0]?.join(' ') ?? ''));
    if (!tbl) throw new Error('ReSyncED Table 2 not found');

    type Entry = { lseC: number; lseD: number; fid?: number; exp?: number; pref?: number };
    const byModel = new Map<string, Partial<Record<'dubbed' | 'random' | 'tts', Entry>>>();
    for (const r of tbl.slice(1)) {
      const rawMethod = (r[0] ?? '').trim();
      if (/Unsynced|Without Lip|Untranslated/i.test(rawMethod)) continue;
      const vtype = (r[1] ?? '').trim().toLowerCase();
      if (vtype !== 'dubbed' && vtype !== 'random' && vtype !== 'tts') continue;
      const lseD = num(r[2]);
      const lseC = num(r[3]);
      if (lseD === undefined || lseC === undefined) continue;
      const fid = num(r[4]);
      const exp = num(r[7]);
      const pref = num(r[8]);
      const model = cleanMethod(rawMethod);
      const rec = byModel.get(model) ?? {};
      rec[vtype] = { lseC, lseD, fid, exp, pref };
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (!rec.dubbed || !rec.random || !rec.tts) continue;
      const all = [rec.dubbed, rec.random, rec.tts];
      const metrics: Record<string, number> = {
        dubbed: rec.dubbed.lseC,
        random: rec.random.lseC,
        tts: rec.tts.lseC,
        lseD: r3(all.reduce((s, e) => s + e.lseD, 0) / 3),
      };
      if (all.every((e) => e.fid !== undefined)) metrics.fid = r2(all.reduce((s, e) => s + e.fid!, 0) / 3);
      if (all.every((e) => e.exp !== undefined)) metrics.overallExperience = r2(all.reduce((s, e) => s + e.exp!, 0) / 3);
      if (all.every((e) => e.pref !== undefined)) metrics.preference = r2(all.reduce((s, e) => s + e.pref!, 0) / 3);
      rows.push({
        model,
        score: r3(all.reduce((s, e) => s + e.lseC, 0) / 3),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
