import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { firstNum, guardSnapshot, round } from '../lib/boards/np-ax4-tables.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

// The unversioned URL now serves v2. Keep the reviewed v1 methods and their matching reset experiment.
const feed = 'https://arxiv.org/html/2606.26094v1';

export function revengeRows(html: string): LeaderboardRow[] {
  const tables = publishedTables(html);
  function table(anchor: string, digest: string, figureDigest: string) {
    const matches = tables.filter(t => t.anchor === anchor);
    if (matches.length !== 1 || matches[0].digest !== digest || matches[0].figureDigest !== figureDigest)
      throw new Error('Changed RevengeBench v1 table ' + anchor);
    return matches[0].rows;
  }
  const methods = table('S4.T3', 'd0320a3349d8f9dbc0a2', '9f56af557919a66904f4');
  const closed = table('S5.T4', '670ddf8bd35de7b82b04', 'e4b94db76f2b36ea2a81');
  const agreement = (distance: number) => round((1 - distance) * 100, 1);
  const rows: LeaderboardRow[] = [];
  for (const [name, method, ...cells] of methods) {
    if (method !== 'Probe (Active)') continue;
    const [bs, ha, pk, rc, rr, mean] = cells.map(firstNum);
    const alternative = (label: string) => firstNum(methods.find(r => r[0] === name && r[1] === label)?.[7]);
    const passive = alternative('No Probe'), description = alternative('Desc-Only');
    if (bs === undefined || ha === undefined || pk === undefined || rc === undefined || rr === undefined ||
        mean === undefined || passive === undefined || description === undefined) {
      throw new Error('Incomplete RevengeBench v1 methods for ' + name);
    }
    // Table 4 includes only two of Table 3's four models. It cannot supply additional headline scores.
    const pair = closed.find(r => r[0] === name);
    rows.push({
      model: guardSnapshot(name), score: agreement(mean),
      metrics: {
        battleSnake: agreement(bs), halite: agreement(ha), poker: agreement(pk),
        roboCode: agreement(rc), robotRumble: agreement(rr), meanDistance: mean,
        noProbeAgreement: agreement(passive), descOnlyAgreement: agreement(description),
        ...(pair ? { persistentClosed: Number(pair[1]), resetClosed: Number(pair[2]) } : {}),
      },
    });
  }
  if (rows.length !== 4) throw new Error('Incomplete RevengeBench v1 model coverage');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'revengebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.26094v1',
  feed,
  terms: 'RevengeBench v1, Tables 3 and 4 (arXiv:2606.26094v1, CC BY 4.0). arXiv robots.txt allows /html with a 15-second crawl delay.',
  headline: 'Held-out action agreement (100 minus mean best action distance) under active probing across five CodeClash games.',
  parts: {
    battleSnake: { name: 'BattleSnake', group: 'Game' },
    halite: { name: 'Halite', group: 'Game' },
    poker: { name: 'Poker', group: 'Game' },
    roboCode: { name: 'RoboCode', group: 'Game' },
    robotRumble: { name: 'RobotRumble', group: 'Game' },
  },
  stats: {
    meanDistance: { name: 'Mean best action distance', unit: 'score', better: 'lower' },
    noProbeAgreement: { name: 'No-probe action agreement', unit: '%', better: 'higher' },
    descOnlyAgreement: { name: 'Description-only action agreement', unit: '%', better: 'higher' },
    persistentClosed: { name: 'Initial distance closed (persistent)', unit: '%', better: 'higher' },
    resetClosed: { name: 'Initial distance closed (reset)', unit: '%', better: 'higher' },
  },
  async fetch() {
    return revengeRows(await paperHtml(feed));
  },
};

export default board;
