import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.10471';
const contexts = new Map([['Plain', 'plain'], ['SWEAgent', 'sweAgent'], ['TraeAgent', 'traeAgent']]);
const measures = [
  ['Hp', 'HP', '%'], ['F2p', 'F2P', '%'], ['Ec', 'EC', '%'], ['Cfg', 'CFG', '%'], ['AvgTests', 'average generated tests', 'count'],
];

const board: Leaderboard = {
  benchmark: 'testexplora',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-ND 4.0 (arXiv:2602.10471)',
  headline: 'Fail-to-Pass (F2P) verified bug-discovery rate (%) on full TestExplora across Black Box and White Box settings (Table 3)',
  parts: {
    hp: { name: 'Head Pass Rate (Full)', group: 'TestExplora Full', unit: '%', better: 'higher' },
    ec: { name: 'Executable Coverage (Full)', group: 'TestExplora Full', unit: '%', better: 'higher' },
    cfg: { name: 'CFG Coverage (Full)', group: 'TestExplora Full', unit: '%', better: 'higher' },
    liteF2p: { name: 'F2P (Lite)', group: 'TestExplora-Lite', unit: '%', better: 'higher' },
    liteHp: { name: 'Head Pass Rate (Lite)', group: 'TestExplora-Lite', unit: '%', better: 'higher' },
    liteEc: { name: 'Executable Coverage (Lite)', group: 'TestExplora-Lite', unit: '%', better: 'higher' },
    liteCfg: { name: 'CFG Coverage (Lite)', group: 'TestExplora-Lite', unit: '%', better: 'higher' },
  },
  stats: {
    ...Object.fromEntries(Array.from(contexts).flatMap(([context, key]) => measures.map(([suffix, label, unit]) => [
      key + suffix, { name: context + ' ' + label, unit, note: 'Separate Table 4 White Box context experiment. The headline uses Table 3.' },
    ]))),
    avgTests: { name: 'Average Generated Tests (Full)', unit: 'count', better: 'higher' },
    liteAvgTests: { name: 'Average Generated Tests (Lite)', unit: 'count', better: 'higher' },
  },
  aliases: {
    'Qwen3-Coder-30B-A3B': 'qwen3-coder-30b-a3b-instruct',
    'o3-mini': 'o3-mini',
    'o4-mini': 'o4-mini',
    'GPT-5-mini': 'gpt-5-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table 3\b/i.test(t.caption) && /TestExplora/i.test(t.caption));
    if (!tbl) throw new Error('TestExplora Table 3 not found');
    const comparison = tables.find(t => /Table 4\b/.test(t.caption) && /White Box context/.test(t.caption));
    if (!comparison || comparison.rows[0]?.[0] !== 'Context') throw new Error('TestExplora Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const setting = r[0]?.trim() ?? '';
      const rawModel = r[1]?.trim() ?? '';
      if (!/^(Black Box|White Box)$/i.test(setting) || !rawModel) continue;

      const f2p = firstNum(r[3]);
      if (f2p === undefined) continue;

      // Paper text (Section 4) identifies Table 3's "Qwen3-Ccoder-30B" typo as Qwen3-Coder-30B-A3B
      const canon = /^Qwen3-C+oder-30B$/i.test(rawModel) ? 'Qwen3-Coder-30B-A3B' : guardSnapshot(rawModel);

      const metrics: Record<string, number> = {};
      if (setting === 'White Box' && (rawModel === 'o4-mini' || rawModel === 'GPT-5-mini')) {
        for (const [context, key] of contexts) {
          const matches = comparison.rows.filter(row => row[0] === context && row[1] === rawModel);
          if (matches.length !== 1) throw new Error('Missing or duplicate White Box context');
          measures.forEach(([suffix], i) => {
            const value = firstNum(matches[0][2 + i]);
            if (value === undefined) throw new Error('Incomplete Table 4 row');
            metrics[key + suffix] = value;
          });
        }
      }
      const hp = firstNum(r[2]);
      const ec = firstNum(r[4]);
      const cfg = firstNum(r[5]);
      const avgTests = firstNum(r[6]);
      const liteHp = firstNum(r[7]);
      const liteF2p = firstNum(r[8]);
      const liteEc = firstNum(r[9]);
      const liteCfg = firstNum(r[10]);
      const liteAvgTests = firstNum(r[11]);

      if (hp !== undefined) metrics.hp = hp;
      if (ec !== undefined) metrics.ec = ec;
      if (cfg !== undefined) metrics.cfg = cfg;
      if (avgTests !== undefined) metrics.avgTests = avgTests;
      if (liteF2p !== undefined) metrics.liteF2p = liteF2p;
      if (liteHp !== undefined) metrics.liteHp = liteHp;
      if (liteEc !== undefined) metrics.liteEc = liteEc;
      if (liteCfg !== undefined) metrics.liteCfg = liteCfg;
      if (liteAvgTests !== undefined) metrics.liteAvgTests = liteAvgTests;

      rows.push({
        model: canon,
        setting,
        score: f2p,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
