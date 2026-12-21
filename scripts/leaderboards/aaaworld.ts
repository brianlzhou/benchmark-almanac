// AAAWorld's public project page moved. Tables B2–B4 and the GameGen
// reference CSVs report the same fixed OpenCode schedule at full precision.
import { createHash } from 'node:crypto';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const url = 'https://arxiv.org/html/2611.38800v1';
const reference = 'https://raw.githubusercontent.com/InfRec-Cardinal/AAAWorld/main/scoring/reference/gamegen-gra-v1/';
const fields = ['passRate', 'autoScore', 'ra', 'low', 'high', 'ec', 'stability', 'playability', 'visual', 'interactivity'];
const labels = ['automated pass rate', 'automated quality score', 'relative accuracy', 'lower 95% RA bound',
  'upper 95% RA bound', 'experience composite', 'stability', 'playability', 'visual quality', 'interactivity'];
const judges = ['gemini', 'qwen', 'trained'] as const;
const tierKey = (tier: string, field: string) => tier === 'easy' ? field : tier + field[0].toUpperCase() + field.slice(1);
const stats: Record<string, BoardStat> = {
  humanTasks: { name: 'Human Elo tasks', unit: 'count' },
  graTasks: { name: 'Automated reviewer tasks', unit: 'count' },
  opponents: { name: 'OpenCode opponents', unit: 'count' },
  averageElo: { name: 'Average Elo', unit: 'elo', better: 'higher', note: 'Mean across the human and three automated Elo ratings.' },
  humanElo: { name: 'Human Elo', unit: 'elo', better: 'higher', note: 'Human ratings over each generator’s observed single-round schedule.' },
  humanLow: { name: 'Human Elo, lower 95% bound', unit: 'elo' },
  humanHigh: { name: 'Human Elo, upper 95% bound', unit: 'elo' },
  challengeElo: { name: 'Challenge-only human Elo', unit: 'elo', better: 'higher', note: 'Separate fit on five generators and 15 common tasks.' },
};
for (const tier of ['easy', 'medium', 'hard', 'challenge']) {
  fields.forEach((field, i) => {
    if (field === 'ra' || (tier === 'easy' && ['low', 'high'].includes(field))) return;
    const name = tier[0].toUpperCase() + tier.slice(1) + ' ' + labels[i];
    stats[tierKey(tier, field)] = {
      name, unit: [0, 3, 4].includes(i) ? '%' : 'score',
      ...([3, 4].includes(i) ? {} : { better: 'higher' as const }),
    };
  });
}
for (const [i, key] of judges.entries()) {
  const name = ['Gemini GRA', 'Qwen GRA', 'AAAWorld GRA'][i];
  stats[key + 'Elo'] = { name: name + ' Elo', unit: 'elo', better: 'higher' };
  stats[key + 'Mean'] = { name: name + ' mean', unit: 'score', better: 'higher' };
}

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function interval(cell: string) {
  const match = cell.match(/^\[([\d.]+), ([\d.]+)\]$/);
  if (!match) throw new Error('AAAWorld: interval missing');
  return [Number(match[1]), Number(match[2])];
}

export function readAAAWorld(html: string, files: string[]): LeaderboardRow[] {
  const figures = [...html.matchAll(/<figure id="A2\.T[234]" class="ltx_table">[\s\S]*?<\/figure>/g)].map(m => m[0]);
  const grids = figures.map(f => paperTables(f)[0]?.map(row => row.map(c => c.text)));
  // Pin captions, coordinates and labels as well as all scores. B3 interleaves
  // the first two OpenCode runs with other harnesses for those two models.
  if (digest([figures.map(text), grids]) !== '9047bd8d450c9a718a04db6a54e2f3696f57de4c970d7d7b2b0ffefa6d6dd4e1') {
    throw new Error('AAAWorld: review OpenCode tier tables and Elo schedule');
  }
  if (digest(files.map(f => f.replaceAll('\r\n', '\n'))) !== '63c060bf6648e4ed12ea1520fe53895580c3f3259a12f4279f4ce43295da47b2') {
    throw new Error('AAAWorld: review the GameGen reference release');
  }
  const [b2, b3, b4] = grids;
  function tier(rows: string[][]) {
    const scores = new Map<string, number[]>();
    for (const [model, pass, auto, ra, ci, ...rest] of rows) {
      const values = [Number(pass), Number(auto), Number(ra), ...interval(ci), ...rest.map(Number)];
      if (scores.has(model) || values.length !== fields.length || values.some((x, i) =>
          !Number.isFinite(x) || x < 0 || x > (i > 5 ? 25 : 100)) ||
          values[2] < values[3] || values[2] > values[4]) throw new Error('AAAWorld: invalid tier result');
      scores.set(model, values);
    }
    return scores;
  }
  const easy = tier(b2.slice(3, 11)), medium = tier(b2.slice(12, 16)), hard = tier(b2.slice(17, 19));
  const challenge = tier([[b3[2][0], ...b3[3].slice(1)], [b3[8][0], ...b3[9].slice(1)], ...b3.slice(15)]);
  const schedule = b4.slice(2);
  const [averages, ...references] = files.map(parseCsv);
  const primary = references.map(rows => rows.filter(r => r.scope === 'primary'));
  if (averages.length !== 11 || schedule.length !== 11 || primary.some(r => r.length !== 11)) {
    throw new Error('AAAWorld: rating schedule changed');
  }
  return [...easy].map(([model, v]) => {
    const metrics: Record<string, number> = {};
    for (const [key, table] of [['easy', easy], ['medium', medium], ['hard', hard], ['challenge', challenge]] as const) {
      table.get(model)?.forEach((x, i) => {
        if (key !== 'easy' || ![2, 3, 4].includes(i)) metrics[tierKey(key, fields[i])] = x;
      });
    }
    const avg = averages.find(r => r.generator === model), human = schedule.find(r => r[1] === model);
    const tasks = 30 + (medium.has(model) ? 40 : 0) + (hard.has(model) ? 50 : 0) + (challenge.has(model) ? 15 : 0);
    if (!avg || !human || Number(human[2]) !== tasks || Math.abs(Number(avg.human_elo) - Number(human[4])) > 0.05001) {
      throw new Error('AAAWorld: schedule mismatch');
    }
    const [humanLow, humanHigh] = interval(human[5]);
    // The authors exclude two Medium builds with unresolved identity from the GRA fits.
    const graTasks = model === 'Fable 5.1' ? 68 : tasks;
    Object.assign(metrics, { humanElo: Number(avg.human_elo), humanLow, humanHigh, humanTasks: tasks,
      graTasks, averageElo: Number(avg.average_elo) });
    let sum = metrics.humanElo;
    for (const [i, judge] of judges.entries()) {
      const matches = primary[i].filter(r => r.generator === model);
      const r = matches[0];
      if (matches.length !== 1 || r.protocol_id !== 'gamegen-gra-v1' || r.round !== '1' || r.harness !== 'OpenCode' ||
          r.strategy !== 'R1' || r.status !== 'final' || r.judge !== judge || Number(r.common_tasks) !== graTasks ||
          r.opponents !== human[3] || r.elo !== avg[judge + '_elo'] || !Number.isFinite(Number(r.mean_overall))) {
        throw new Error('AAAWorld: primary reviewer results disagree');
      }
      metrics[judge + 'Elo'] = Number(r.elo);
      metrics[judge + 'Mean'] = Number(r.mean_overall);
      sum += Number(r.elo);
    }
    if (!Number.isFinite(sum + metrics.averageElo) || Math.abs(metrics.averageElo - sum / 4) > 1e-6 ||
        humanLow > metrics.humanElo || humanHigh < metrics.humanElo) throw new Error('AAAWorld: invalid Elo average or bounds');
    metrics.opponents = Number(human[3]);
    if (challenge.has(model)) metrics.challengeElo = Number(human[7]);
    return { model, setting: 'Single-round', harness: 'OpenCode', score: v[2], low: v[3], high: v[4], metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'aaaworld', static: 'paper', url, feed: url,
  terms: 'AAAWorld publishes the OpenCode comparisons in arXiv:2611.38800v1 Tables B2–B4 and the reference CSVs in InfRec-Cardinal/AAAWorld under scoring/reference/gamegen-gra-v1.',
  harnesses: 'system',
  headline: 'Human relative accuracy on the 30 Easy tasks shared by eight OpenCode generators. Elo ratings use each generator’s own schedule. Three more generators entered Challenge alone.',
  parts: {
    mediumRa: { name: 'Medium tier RA', unit: '%', better: 'higher' },
    hardRa: { name: 'Hard tier RA', unit: '%', better: 'higher' },
    challengeRa: { name: 'Challenge RA', unit: '%', better: 'higher' },
  },
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(url);
    const files = await Promise.all(['average', ...judges].map(name => fetchText(reference + 'leaderboard_' + name + '.csv')));
    return readAAAWorld(html, files);
  },
};
export default board;
