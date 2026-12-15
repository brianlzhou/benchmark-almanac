// The organizers publish a complete finishing order after the stepladder tournament.
// Earlier round points explain the seeding. The trajectory prediction contest is separate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://docs.google.com/document/d/e/2PACX-1vSEvQSYi020UJ4ZPBIlU0FSqP0_Mw3i-ZFssocvPZUelextl6skdjGP4F1AdD1veBljg9CGdAPThBVW/pub';
function number(v: string) {
  if (!/^\d+(?:\.\d+)?$/.test(v)) throw new Error('Invalid RoboCup statistic');
  return Number(v);
}
const board: Leaderboard = {
  benchmark: 'robocup-soccer-simulation-2d-league',
  url: 'https://www.rcss.dev/rc26/rc26-information-board',
  feed,
  terms: 'The league organizers embed this public document on their 2026 information board.',
  headline: 'Final place in the 2026 RoboCup Soccer Simulation 2D main tournament. The world champion ranks first.',
  stats: {
    earlyPoints: { name: 'Points in rounds 1–3', unit: 'count', better: 'higher' },
    earlyGames: { name: 'Games in rounds 1–3', unit: 'count' },
    earlyAverage: { name: 'Average points in rounds 1–3', unit: 'score', better: 'higher' },
    earlyRank: { name: 'Place after round 3', unit: 'count', better: 'lower' },
    firstPoints: { name: 'First main round points', unit: 'count', better: 'higher' },
    secondPoints: { name: 'Second main round points', unit: 'count', better: 'higher' },
    mainPoints: { name: 'Main round points', unit: 'count', better: 'higher' },
    mainRank: { name: 'Main round place', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    if (!html.includes('Information Board: RoboCup 2026') || !html.includes('Final standings') ||
        !html.includes('Step ladder tournament')) throw new Error('Unexpected RoboCup event');
    const all = tables(html).map(t => t.map(row => row.map(c => c.text)));
    const get = (title: string, count: number) => {
      const matches = all.filter(t => t[0]?.[0] === title);
      if (matches.length !== 1 || matches[0].length !== count) throw new Error('Changed RoboCup table ' + title);
      return matches[0];
    };
    const seed = get('Team', 14);
    if (seed[0].join('|') !== 'Team|Total points|No. of Games|Average Points|Rank') throw new Error('Changed seeding');
    const byName = (rows: string[][]) => new Map(rows.map(r => [r[0], r.slice(1)]));
    const early = byName(seed.slice(1));
    const group = (title: string, count: number, end: string) => {
      const [head, ...rows] = get(title, count);
      if (!head.join('|').endsWith(end)) throw new Error('Changed main round');
      return rows;
    };
    const first = byName([...group('Group Q', 8, '|Points'), ...group('Group R', 7, '|Points')]);
    const second = byName([...group('Group S', 8, '|Points|Sum|Rank'), ...group('Group T', 7, '|Points|Sum|Rank')]);
    const seen = new Set<string>();
    return get('World Champion', 13).map(([label, model], i) => {
      const score = i + 1;
      const place = ['World Champion', 'Runner-up', '3rd'][i] ?? score + 'th';
      if (label !== place || !model || seen.has(model) || !early.has(model) || !first.has(model) || !second.has(model)) {
        throw new Error('Invalid RoboCup final standings');
      }
      seen.add(model);
      const [earlyPoints, earlyGames, earlyAverage, earlyRank] = early.get(model)!.map(number);
      const firstPoints = number(first.get(model)!.at(-1)!);
      const [secondPoints, mainPoints, mainRank] = second.get(model)!.slice(-3).map(number);
      if (!earlyGames || !earlyRank || firstPoints + secondPoints !== mainPoints) throw new Error('Inconsistent RoboCup rounds');
      return { model, submitter: model, setting: 'RoboCup 2026', score, date: '2026-07-05',
        metrics: { earlyPoints, earlyGames, earlyAverage, earlyRank, firstPoints, secondPoints, mainPoints, mainRank } };
    });
  },
};
export default board;
