import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.29360';

function mapModel(name: string, scale: string): string {
  const n = name.trim();
  const sc = scale.trim();
  if (/^WAN\s*2\.1$/i.test(n) && /^14B$/i.test(sc)) return 'Wan2.1-I2V-14B-480P';
  if (/^WAN\s*2\.2$/i.test(n) && /^5B$/i.test(sc)) return 'Wan2.2-TI2V-5B';
  if (sc && !/^closed$/i.test(sc)) return `${n}-${sc}`;
  return n;
}

const board: Leaderboard = {
  benchmark: 'mirabench-robotic-world-models',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 main MiraBench results spanning L1 physics adherence, L2 action-following, and L3 failure preservation for vector- and text-conditioned robotic world models.',
  aliases: {
    'Happy Horse': 'happyhorse-1-0',
  },
  headline: 'Unweighted mean of the seven Table 2 percentage reliability metrics across L1 physics adherence, L2 action-following, and L3 failure preservation.',
  parts: {
    obj: { name: 'L1 Object Consistency', unit: '%', better: 'higher' },
    occ: { name: 'L1 Occlusion Consistency', unit: '%', better: 'higher' },
    rule: { name: 'L1 Physics Rule', unit: '%', better: 'higher' },
    tcr: { name: 'L2 Task Completion', unit: '%', better: 'higher' },
    ops: { name: 'L2 Object Presence', unit: '%', better: 'higher' },
    gen: { name: 'L2 Generalization', unit: '%', better: 'higher' },
    biasRes: { name: 'L3 Bias Resistance', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('mirabench-robotic-world-models: Table 2 not found');

    const out: LeaderboardRow[] = [];
    let conditioning = '';
    for (const r of t2.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (/vector-conditioned/i.test(c0)) {
        conditioning = 'vector-conditioned';
        continue;
      }
      if (/text-conditioned/i.test(c0)) {
        conditioning = 'text-conditioned';
        continue;
      }
      const vals = [2, 3, 4, 5, 6, 7, 8].map((i) => firstNum(r[i]));
      if (!c0 || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const score = round(nums.reduce((a, b) => a + b, 0) / nums.length, 2);
      const model = mapModel(c0, c1);
      const needsSetting = /^Cosmos-GR1-14B$/i.test(model);

      out.push({
        model,
        ...(needsSetting && conditioning ? { setting: conditioning } : {}),
        score,
        metrics: {
          obj: nums[0],
          occ: nums[1],
          rule: nums[2],
          tcr: nums[3],
          ops: nums[4],
          gen: nums[5],
          biasRes: nums[6],
        },
      });
    }
    return out;
  },
};

export default board;
