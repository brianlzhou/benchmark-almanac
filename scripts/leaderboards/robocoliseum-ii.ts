// The Overall feed includes both official rankings. Keep their order and their source labels in the tables.
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const benchmark = 'robocoliseum-ii';
const pageURL = 'https://robocoliseum.ai/robocoliseum/leaderboard?season=season2&model_type=';
const endpoint = 'https://robocoliseum.ai/api/challenge/leaderboard/v2';
const tracks = {
  finemanip: 'Precision Manipulation',
  crsemb: 'Cross-Embodiment Transfer',
  wbc: 'Whole-Body Coordination',
  dexmanip: 'Dexterous Manipulation',
};
const columns: MeasureTable['columns'] = ['Overall', ...Object.values(tracks)].map(name => ({
  name, definition: name === 'Overall' ? 'Season II score out of 100 as published by the organizers.' : name + ' track score out of 100.',
  unit: 'points', better: 'higher', kind: 'score',
}));

type Group = 'agent' | 'policy';
interface Entry {
  rank: number; model_name: string; model_type: Group; score: number; submit_time: string; paper_link?: string; organization?: string;
  boards: { board: string; score: number }[];
}
interface Page { page: number; per_page: number; total: number; total_pages: number; items: Entry[] }
interface Ranked { label: string; group: Group; row: LeaderboardRow & { metrics: Record<string, number> } }

function points(n: number): number {
  if (!Number.isFinite(n) || n < 0 || n > 1) throw new Error('Invalid RoboColiseum Season II score');
  // The site shifts the decimal exponent before rounding to hundredths of a point.
  const [value, exponent = '0'] = n.toString().split('e');
  return Math.round(Number(value + 'e' + (Number(exponent) + 4))) / 100;
}

async function read() {
  const ranked: Ranked[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  let unrankedAda: number | undefined;
  for (let page = 1; page <= 20; page++) {
    const p = await fetchJson<Page>(endpoint + '?page=' + page + '&per-page=100&model_type=all&sort=score&order=desc');
    if (p.page !== page || p.per_page !== 100 || !Number.isSafeInteger(p.total) || p.total < 32 ||
      (total !== undefined && p.total !== total) || p.total_pages !== Math.ceil(p.total / 100) ||
      p.total_pages > 20 || !Array.isArray(p.items) || p.items.length !== Math.min(100, p.total - (page - 1) * 100))
      throw new Error('Incomplete RoboColiseum Season II page');
    total = p.total;
    for (const item of p.items) {
      const label = item.model_name?.trim();
      const group = item.model_type;
      const score = points(item.score);
      if (!label || seen.has(label) || !['agent', 'policy'].includes(group) || !Array.isArray(item.boards))
        throw new Error('Invalid or duplicate RoboColiseum Season II submission');
      seen.add(label);
      if (item.rank === 0 && item.boards.length === 0) {
        // This score has no reported practice condition. Voyager's no-practice chart is an independent source.
        if (label === 'GPT-Ada' && group === 'agent') unrankedAda = score;
        continue;
      }
      if (item.rank !== ranked.length + 1 || item.boards.length !== 4 || score > (ranked.at(-1)?.row.score ?? 100))
        throw new Error('Review Season II rank or track coverage');
      const metrics: Record<string, number> = {};
      for (const { board, score } of item.boards) {
        if (!Object.hasOwn(tracks, board) || Object.hasOwn(metrics, board)) throw new Error('Invalid Season II track');
        metrics[board] = points(score);
      }
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(item.submit_time) ||
        new Date(item.submit_time.replace(' ', 'T') + 'Z').toISOString().slice(0, 19).replace('T', ' ') !== item.submit_time)
        throw new Error('Invalid Season II submission time');
      const org = item.organization?.trim();
      const result = { date: item.submit_time.slice(0, 10), score, metrics,
        ...(org && org !== 'Baseline' ? { submitter: org } : {}) };
      // Attribute only the documented submission. A later run could use another model or different guidance.
      // https://github.com/HexaFuture/HexaShell/blob/11d48444ca8a09413cb03fe9d6e2521d3e1e8fa3/README.md#L574-L605
      if (label === 'HexaShell') {
        if (group !== 'agent' || item.submit_time !== '2026-12-15 11:04:58' ||
            item.paper_link !== 'https://github.com/HexaFuture/HexaShell' || score !== 54.08)
          throw new Error('Review the model and practice setting for HexaShell');
        ranked.push({ label, group, row: { model: 'GPT-6.2 Astra', harness: label, setting: 'Agent, task guidance from practice runs', ...result } });
      } else {
        const zeroShot = label === 'Dream-1 zero-shot' && group === 'policy';
        ranked.push({ label, group, row: { model: zeroShot ? 'Dream-1' : label, ...result,
          setting: group === 'agent' ? 'Agent' : zeroShot ? 'Policy, zero-shot' : 'Policy' } });
      }
    }
    if (page === p.total_pages) break;
  }
  if (ranked.length < 32 || seen.size !== total) throw new Error('Incomplete RoboColiseum Season II results');
  return { ranked, unrankedAda };
}

const board = {
  benchmark,
  url: pageURL + 'all',
  feed: endpoint + '?page=N&per-page=100&model_type=all&sort=score&order=desc (ranked Overall)',
  terms: 'Aggregate public leaderboard JSON. Robots.txt serves the site shell. No extra board usage terms appear on the public leaderboard or guide.',
  headline: 'Season II reports overall points on a 0 to 100 scale. The leaderboard marks entries without track scores as unranked.',
  parts: tracks,
  harnesses: 'system',
  aliases: { 'π₀.₅': 'pi0-5', 'Muse Wonder 1.0': 'muse-wonder', 'DeepSeek-V4.1-Flash': 'deepseek-v4-1-flash' },
  async fetch() {
    return (await read()).ranked.map(r => r.row);
  },
  async fetchWithTables(resolve, retrieved) {
    const { ranked, unrankedAda } = await read();
    function table(group: Group): MeasureTable {
      const agent = group === 'agent';
      const entries = ranked.filter(r => r.group === group);
      if (entries.length < (agent ? 17 : 15)) throw new Error('Incomplete Season II ' + group + ' rankings');
      if (agent && (!entries.some(r => r.label === 'HexaShell') || !entries.some(r => r.label === 'GPT-6.2 Astra')))
        throw new Error('Review Season II HexaShell and baseline coverage');
      const adaNote = unrankedAda === undefined ? '' :
        ` The organizers list GPT-Ada at ${unrankedAda} points without a rank, track scores or a practice condition.`;
      return {
        key: 'season-ii-' + group, title: agent ? 'Season II agents' : 'Season II robot policies',
        source: pageURL + group, retrieved,
        locator: 'Season II, ' + (agent ? 'Agent' : 'Policy') + ', Overall, ranked entries in score order.',
        condition: 'The organizers score 50 tasks on a fixed test set. They rank agents and policies separately.',
        note: agent
          ? 'HexaShell used GPT-6.2 Astra with practice rounds. The organizers also list a separate GPT-6.2 Astra baseline.' + adaNote
          : 'Each score uses the organizer’s 100-point scale. The hidden test for overfitting does not contribute to the overall score.',
        columns,
        rows: entries.map(({ label, row }) => {
          // Preserve table identities by source label, including the two distinct Dream-1 submissions.
          const model = resolve(row.harness ? row.model : label);
          const values = [row.score, ...Object.keys(tracks).map(key => row.metrics[key])];
          return { label, ...(model ? { model } : {}),
            ...(row.harness ? { harnessId: 'hexashell', setting: 'GPT-6.2 Astra with task guidance from practice runs' } : {}), values };
        }),
      };
    }
    return { rows: ranked.map(r => r.row), tables: { [benchmark]: [table('agent'), table('policy')] } };
  },
} satisfies Leaderboard;
export default board;
