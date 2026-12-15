// UZH-FPV Drone Racing Dataset live leaderboard (University of Zurich Robotics and Perception Group).
// The project page moved to fpv.ifi.uzh.ch, which embeds the full leaderboard JSON in #uzh-leaderboard's data-entries attribute.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://fpv.ifi.uzh.ch/uzh/uzh-fpv-leader-board/';

const SEQS: [string, string, string][] = [
  ['indoor_forward_11', 'indoorForward11', 'Indoor forward 11'],
  ['indoor_forward_12', 'indoorForward12', 'Indoor forward 12'],
  ['indoor_45_3', 'indoor45_3', 'Indoor 45 deg 3'],
  ['indoor_45_16', 'indoor45_16', 'Indoor 45 deg 16'],
  ['outdoor_forward_9', 'outdoorForward9', 'Outdoor forward 9'],
  ['outdoor_forward_10', 'outdoorForward10', 'Outdoor forward 10'],
];

interface FpvEntry {
  team?: { name?: string; link?: string };
  Sensor?: string;
  'Translation (percent)'?: number;
  'Rotation (deg/m)'?: number;
}

const board: Leaderboard = {
  benchmark: 'uzh-fpv-drone-racing-dataset',
  url: URL,
  feed: `${URL} (#uzh-leaderboard data-entries JSON)`,
  terms: 'Public academic leaderboard hosted by the Robotics and Perception Group at the University of Zurich.',
  parts: Object.fromEntries(SEQS.map(([, key, name]) => [key, { name, group: 'Sequence', unit: '%' as const, better: 'lower' as const }])),
  stats: {
    rotation: { name: 'Rotation error', unit: 'score', better: 'lower', note: 'Relative rotation error in degrees per meter.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const m = html.match(/id="uzh-leaderboard"[^>]*data-entries="([^"]+)"|data-entries="([^"]+)"[^>]*id="uzh-leaderboard"/i) ?? html.match(/data-entries="([^"]+)"/i);
    if (!m) throw new Error('UZH-FPV data-entries attribute not found');
    const raw = (m[1] ?? m[2]).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'");
    const data = JSON.parse(raw) as Record<string, FpvEntry[]>;
    const main = data.main ?? [];
    if (!main.length) throw new Error('UZH-FPV main leaderboard empty');
    const seqMap = new Map<string, Record<string, number>>();
    for (const [srcKey, partKey] of SEQS) {
      for (const e of data[srcKey] ?? []) {
        const name = e.team?.name?.trim();
        const t = e['Translation (percent)'];
        if (!name || typeof t !== 'number' || !Number.isFinite(t)) continue;
        const k = `${name}|${e.Sensor ?? ''}`;
        const rec = seqMap.get(k) ?? {};
        rec[partKey] = t;
        seqMap.set(k, rec);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const e of main) {
      const model = e.team?.name?.trim();
      const score = e['Translation (percent)'];
      if (!model || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = { ...(seqMap.get(`${model}|${e.Sensor ?? ''}`) ?? {}) };
      const rot = e['Rotation (deg/m)'];
      if (typeof rot === 'number' && Number.isFinite(rot)) metrics.rotation = rot;
      const link = e.team?.link?.trim();
      rows.push({
        model,
        score,
        ...(e.Sensor ? { setting: e.Sensor } : {}),
        ...(link && /^https?:\/\//.test(link) ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`UZH-FPV has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
