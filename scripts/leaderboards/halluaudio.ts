// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// HalluAudio evaluates hallucination detection in large audio-language models across speech (Table 4), sound (Table 5) and music (Table 6).
// Only the seven models evaluated across all three audio domains are included, and six single-domain or two-domain models are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.19300v1';
const r2 = (v: number) => Math.round(v * 100) / 100;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const board: Leaderboard = {
  benchmark: 'halluaudio',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.19300',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2604.19300 with robots.txt allowing HTML access.',
  headline: 'The paper reports speech (Table 4), sound (Table 5) and music (Table 6) domain averages separately without a combined overall score, so this is the plain mean across all three domains.',
  parts: {
    speech: { name: 'Speech', unit: '%', better: 'higher' },
    sound: { name: 'Environmental sound', unit: '%', better: 'higher' },
    music: { name: 'Music', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const tSpeech = ts.find((g) => g[0]?.[0] === 'Model' && g[1]?.includes('match_d') && g[0]?.at(-1) === 'Average');
    const tSound = ts.find((g) => g[0]?.[0] === 'Model' && g[1]?.includes('coexist') && g[0]?.at(-1) === 'Average');
    const tMusic = ts.find((g) => g[0]?.[0] === 'Model' && g[1]?.includes('instru_id') && g[0]?.at(-1) === 'Average');
    if (!tSpeech || !tSound || !tMusic) throw new Error('HalluAudio Tables 4, 5 or 6 not found');

    const mapAvg = (t: string[][]) => {
      const m = new Map<string, { name: string; avg: number }>();
      for (const r of t.slice(2)) {
        const name = (r[0] ?? '').trim();
        const avg = num(r.at(-1));
        if (name && avg !== undefined) m.set(norm(name), { name, avg });
      }
      return m;
    };

    const sp = mapAvg(tSpeech);
    const so = mapAvg(tSound);
    const mu = mapAvg(tMusic);

    const rows: LeaderboardRow[] = [];
    for (const [k, sRec] of sp) {
      const oRec = so.get(k);
      const mRec = mu.get(k);
      if (!oRec || !mRec) continue;
      const model = /^Gemini[- ]?2\.5[- ]?Flash$/i.test(sRec.name) ? 'Gemini 2.5 Flash (snapshot unspecified)' : sRec.name;
      rows.push({
        model,
        score: r2((sRec.avg + oRec.avg + mRec.avg) / 3),
        metrics: { speech: sRec.avg, sound: oRec.avg, music: mRec.avg },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
