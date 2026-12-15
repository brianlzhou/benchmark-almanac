import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://yoloytang.me/MMPerspective/#leaderboard';
const FEED = 'https://yoloytang.me/MMPerspective/';

const board: Leaderboard = {
  benchmark: 'mmperspective',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on their project page whose robots.txt permits automated reading.',
  aliases: {
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: {
    perception: { name: 'Perspective Perception', group: 'Overview' },
    reasoning: { name: 'Perspective Reasoning', group: 'Overview' },
    robustness: { name: 'Perspective Robustness', group: 'Overview' },
    vpp: { name: 'VPP', group: 'Subtask' },
    clp: { name: 'CLP', group: 'Subtask' },
    vap: { name: 'VAP', group: 'Subtask' },
    ldp: { name: 'LDP', group: 'Subtask' },
    ptr: { name: 'PTR', group: 'Subtask' },
    lrr: { name: 'LRR', group: 'Subtask' },
    ovr: { name: 'OVR', group: 'Subtask' },
    pts: { name: 'PTS', group: 'Subtask' },
    vpc: { name: 'VPC', group: 'Subtask' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t.some((r) => r.some((c) => /^VPP$/i.test(c.text))));
    if (!table) throw new Error('MMPerspective leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table) {
      if (r.length < 14) continue;
      const name = cleanModelName(r[0].text);
      if (!name || /^Model$/i.test(name)) continue;
      const score = num(r[12]?.text);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['vpp', 1],
        ['clp', 2],
        ['vap', 3],
        ['ldp', 4],
        ['ptr', 5],
        ['lrr', 6],
        ['ovr', 7],
        ['pts', 8],
        ['vpc', 9],
        ['perception', 10],
        ['reasoning', 11],
        ['robustness', 13],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No MMPerspective rows parsed');
    return rows;
  },
};

export default board;
