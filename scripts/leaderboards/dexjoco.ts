import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.16257';

function mapPolicy(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^π\s*0\.5$/i.test(s)) return 'pi0.5';
  if (/^GR00T\s+N1\.5$/i.test(s)) return 'GR00T-N1.5';
  return s;
}

const board: Leaderboard = {
  benchmark: 'dexjoco',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table II mean dexterous manipulation success rates (%) across 11 MuJoCo tasks under object placement (rand-obj) and full visual-and-object (rand-full) randomization, paired with Table III single-arm RTX 4090 inference latency.',
  headline: 'Unweighted mean of Table II rand-obj and rand-full 11-task average success rates (%).',
  parts: {
    randObj: { name: 'Object Randomization (rand-obj)', unit: '%', better: 'higher' },
    randFull: { name: 'Full Randomization (rand-full)', unit: '%', better: 'higher' },
  },
  stats: {
    latencyMs: { name: '1-Arm Latency (RTX 4090)', unit: 'ms', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^TABLE\s*II\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('dexjoco: Table II not found');
    const t3 = tables.find((t) => /^TABLE\s*III\b/i.test(t.caption.trim()));

    const latByPolicy = new Map<string, number>();
    if (t3 && t3.rows.length >= 2) {
      const hdr = t3.rows[0] ?? [];
      const row1 = t3.rows.find((r) => /^1-arm$/i.test((r[0] ?? '').trim()));
      if (row1) {
        for (let ci = 1; ci < hdr.length; ci++) {
          const name = (hdr[ci] ?? '').trim();
          const lat = firstNum(row1[ci]);
          if (name && lat !== undefined) {
            const key = /^GR00T$/i.test(name) ? 'gr00t-n1.5' : mapPolicy(name).toLowerCase();
            latByPolicy.set(key, lat);
          }
        }
      }
    }

    const avgRow = t2.rows.find((r) => /^Avg\.?$/i.test((r[0] ?? '').trim()));
    if (!avgRow) throw new Error('dexjoco: Avg row not found in Table II');
    const modelHdr = t2.rows[0] ?? [];

    const out: LeaderboardRow[] = [];
    for (let ci = 1; ci < modelHdr.length; ci += 4) {
      const rawName = (modelHdr[ci] ?? '').trim();
      if (!rawName) continue;
      const randObj = firstNum(avgRow[ci]);
      const randFull = firstNum(avgRow[ci + 2]);
      if (randObj === undefined || randFull === undefined) continue;

      const model = mapPolicy(rawName);
      const score = round((randObj + randFull) / 2, 2);
      const metrics: Record<string, number> = { randObj, randFull };
      const lat = latByPolicy.get(model.toLowerCase());
      if (lat !== undefined) metrics.latencyMs = lat;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
