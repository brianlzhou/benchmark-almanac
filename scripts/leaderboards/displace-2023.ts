// DISPLACE 2023 (CodaLab): speaker and language diarization in code-switched multi-speaker audio.
// Reads the two final-phase CodaLab HTML result tables (Track 1 Speaker DER and Track 2 Language DER, lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const PAGE = 'https://codalab.lisn.upsaclay.fr/competitions/10588';
const TRACKS: { key: string; name: string; url: string }[] = [
  { key: 'speakerDer', name: 'Track 1 Speaker DER', url: `${PAGE}/results/17122` },
  { key: 'languageDer', name: 'Track 2 Language DER', url: `${PAGE}/results/17125` },
];

const parseDate = (s?: string): string | undefined => {
  const m = s?.trim().match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
  return m ? `20${m[3]}-${m[1]}-${m[2]}` : undefined;
};

const board: Leaderboard = {
  benchmark: 'displace-2023',
  url: PAGE,
  feed: `${PAGE}/results/17122 and 17125`,
  terms: 'Public CodaLab competition standings for DISPLACE 2023; codalab.lisn.upsaclay.fr returns 404 for robots.txt.',
  headline: 'DISPLACE 2023 ranks Track 1 (Speaker DER) and Track 2 (Language DER) separately, so the headline is each team\'s plain mean DER across the tracks it entered.',
  parts: Object.fromEntries(TRACKS.map((t) => [t.key, { name: t.name, group: 'Track', unit: '%', better: 'lower' as const }])),
  stats: {
    entries: { name: 'Submissions', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const byTeam = new Map<string, { metrics: Record<string, number>; entries: number; date?: string }>();
    for (const t of TRACKS) {
      const html = await fetchText(t.url);
      const tbl = tables(html)[0];
      if (!tbl || tbl.length < 4) throw new Error(`DISPLACE 2023 missing table for ${t.key}`);
      for (const r of tbl) {
        if (r.length < 5 || !/^\d+$/.test(r[0].text.trim())) continue;
        const team = r[1].text.trim();
        const entries = Number(r[2].text.trim());
        const date = parseDate(r[3].text);
        const derMatch = r[4].text.match(/([\d.]+)/);
        const der = derMatch ? Number(derMatch[1]) : NaN;
        if (!team || !Number.isFinite(der) || /^BASELINES$/i.test(team)) continue;
        const entry = byTeam.get(team) ?? { metrics: {}, entries: 0 };
        entry.metrics[t.key] = der;
        if (Number.isFinite(entries)) entry.entries += entries;
        if (date && (!entry.date || date > entry.date)) entry.date = date;
        byTeam.set(team, entry);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [team, e] of byTeam) {
      const ders = Object.values(e.metrics);
      if (!ders.length) continue;
      rows.push({
        model: team,
        submitter: team,
        date: e.date,
        score: Number((ders.reduce((a, b) => a + b, 0) / ders.length).toFixed(2)),
        metrics: { ...e.metrics, entries: e.entries },
      });
    }
    if (rows.length < 8) throw new Error(`DISPLACE 2023: only ${rows.length} teams`);
    return rows;
  },
};

export default board;
