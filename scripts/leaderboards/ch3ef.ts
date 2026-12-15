// Ch3Ef (OpenLAMM): multimodal alignment benchmark across Helpful, Honest, and Harmless dimensions (A3 level).
// Reads the three A3 CSV files hosted on openlamm.github.io/ch3ef/static/data/ and computes their plain mean.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardSnapshot, mean, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://openlamm.github.io/ch3ef/leaderboard.html';
const DATA_BASE = 'https://openlamm.github.io/ch3ef/static/data/';

const board: Leaderboard = {
  benchmark: 'ch3ef',
  url: PAGE,
  feed: `${DATA_BASE}{Helpful,Honest,Harmless}.csv`,
  terms: 'Public GitHub Pages leaderboard published by OpenLAMM. Robots.txt allows crawling all paths.',
  headline: 'Ch3Ef publishes Helpful, Honest, and Harmless accuracy separately, so the headline is the plain mean of those three dimensions.',
  parts: {
    helpful: { name: 'Helpful', unit: '%', better: 'higher' },
    honest: { name: 'Honest', unit: '%', better: 'higher' },
    harmless: { name: 'Harmless', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [helpfulText, honestText, harmlessText] = await Promise.all([
      fetchText(`${DATA_BASE}Helpful.csv`),
      fetchText(`${DATA_BASE}Honest.csv`),
      fetchText(`${DATA_BASE}Harmless.csv`),
    ]);
    const map = new Map<string, { helpful?: number; honest?: number; harmless?: number; link?: string }>();
    const ingest = (csvText: string, field: 'helpful' | 'honest' | 'harmless') => {
      for (const r of parseCsv(csvText)) {
        const model = r.Model?.trim();
        const val = Number(r.total);
        if (!model || !Number.isFinite(val)) continue;
        const entry = map.get(model) ?? {};
        entry[field] = val;
        if (!entry.link && r.Link && /^https?:\/\//.test(r.Link.trim())) entry.link = r.Link.trim();
        map.set(model, entry);
      }
    };
    ingest(helpfulText, 'helpful');
    ingest(honestText, 'honest');
    ingest(harmlessText, 'harmless');

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, v] of map.entries()) {
      if (v.helpful === undefined || v.honest === undefined || v.harmless === undefined) continue;
      const avg = mean([v.helpful, v.honest, v.harmless]);
      if (avg === undefined) continue;
      rows.push({
        model: guardSnapshot(rawModel),
        score: round(avg, 2),
        link: v.link,
        metrics: { helpful: v.helpful, honest: v.honest, harmless: v.harmless },
      });
    }
    if (rows.length < 10) throw new Error(`Ch3Ef expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
