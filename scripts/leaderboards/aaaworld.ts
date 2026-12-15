// AAAWorld. The project publishes the same single-round OpenCode tier tables
// as arXiv:2611.38800v1 Tables B2 and B3. It also embeds the three GRA reference
// ratings and human Elo values for the observed schedule (Table B4).
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://bench.cardinal-agi.com/aaaworld/';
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

// Read only data literals. The page contains other harnesses after Challenge.
function tiers(html: string) {
  const tags = [...html.matchAll(/\{key:\x60(easy|medium|hard)\x60,name:\x60\w+\x60,tasks:(\d+),[^{}]*rows:\[/g)];
  if (tags.map(m => m[1] + m[2]).join('|') !== 'easy30|medium40|hard50') throw new Error('AAAWorld: tier protocol changed');
  const start = tags[2].index!;
  const challenge = html.indexOf(']}],', start);
  const end = html.indexOf('[\x60OpenCode\x60,\x60Codex\x60,', challenge);
  if (challenge <= start || end <= challenge) throw new Error('AAAWorld: Challenge section missing');
  const blocks = [html.slice(tags[0].index, tags[1].index), html.slice(tags[1].index, start),
    html.slice(start, challenge), html.slice(challenge, end)];
  return blocks.map((block, i) => {
    const rows = new Map<string, number[]>();
    const pattern = /\{model:\x60([^\x60]+)\x60,pass:([\d.]+),auto:([\d.]+),ra:([\d.]+),ci:\[([\d.]+),([\d.]+)\],ec:([\d.]+),dims:\[([\d.]+),([\d.]+),([\d.]+),([\d.]+)\]}/g;
    for (const [, name, ...raw] of block.matchAll(pattern)) {
      const values = raw.map(Number);
      if (rows.has(name) || values.some((x, j) => !Number.isFinite(x) || x < 0 || x > (j > 5 ? 25 : 100)) ||
          values[2] < values[3] || values[2] > values[4]) throw new Error('AAAWorld: invalid tier result');
      rows.set(name, values);
    }
    if (rows.size !== [8, 4, 2, 5][i]) throw new Error('AAAWorld: unexpected tier size');
    return rows;
  });
}

type Review = { model: string; elo: number; mean: number; tasks: number; primary?: boolean };
type Average = { model: string; mean: number; human: number; humanTasks: number; graTasks: number } &
  Record<typeof judges[number], number>;

const board: Leaderboard = {
  benchmark: 'aaaworld', static: 'paper', url, feed: url,
  terms: 'The authors publish the fixed OpenCode comparisons and reviewer data on their project page and in the AAAWorld repository.',
  harnesses: 'system',
  headline: 'Human relative accuracy on the 30 Easy tasks shared by eight OpenCode generators. Elo ratings use each generator’s own schedule. Three more generators entered Challenge alone.',
  parts: {
    mediumRa: { name: 'Medium tier RA', unit: '%', better: 'higher' },
    hardRa: { name: 'Hard tier RA', unit: '%', better: 'higher' },
    challengeRa: { name: 'Challenge RA', unit: '%', better: 'higher' },
  },
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(url);
    const [easy, medium, hard, challenge] = tiers(html);
    const human = new Map<string, number[]>();
    for (const [, model, elo, low, high, n] of html.matchAll(/\{model:\x60([^\x60]+)\x60,elo:([\d.]+),lo:(\d+),hi:(\d+),rank:\[\d+,\d+\],tasks:(\d+),tiers:\x60[EMHC]+\x60}/g)) {
      human.set(model, [Number(elo), Number(low), Number(high), Number(n)]);
    }
    const averages = JSON.parse(html.match(/const gamegenAverageRows = (\[.*\]);/)?.[1] || '[]') as Average[];
    const reviews = JSON.parse(html.match(/const gamegenReferenceRows = (\{.*});/)?.[1] || '{}') as Record<string, Review[]>;
    if (averages.length !== 11 || human.size !== 11 || judges.some(j => reviews[j]?.filter(x => x.primary).length !== 11)) {
      throw new Error('AAAWorld: rating schedule changed');
    }
    return [...easy].map(([model, v]) => {
      const metrics: Record<string, number> = {};
      for (const [tier, table] of [['easy', easy], ['medium', medium], ['hard', hard], ['challenge', challenge]] as const) {
        table.get(model)?.forEach((x, i) => {
          if (tier !== 'easy' || ![2, 3, 4].includes(i)) metrics[tierKey(tier, fields[i])] = x;
        });
      }
      const average = averages.find(r => r.model === model), h = human.get(model);
      const taskCount = 30 + (medium.has(model) ? 40 : 0) + (hard.has(model) ? 50 : 0) + (challenge.has(model) ? 15 : 0);
      if (!average || !h || h[3] !== taskCount || taskCount !== average.humanTasks || average.graTasks !== (model === 'Fable 5.1' ? 68 : taskCount) ||
          Math.abs(h[0] - average.human) > 0.05001 || h[1] > h[0] || h[2] < h[0]) throw new Error('AAAWorld: schedule mismatch');
      Object.assign(metrics, { humanElo: average.human, humanLow: h[1], humanHigh: h[2], humanTasks: taskCount,
        graTasks: average.graTasks, averageElo: average.mean });
      let sum = average.human;
      for (const judge of judges) {
        const matches = reviews[judge].filter(r => r.primary && r.model === model);
        const r = matches[0];
        if (matches.length !== 1 || r.tasks !== average.graTasks || r.elo !== average[judge] || !Number.isFinite(r.mean)) {
          throw new Error('AAAWorld: primary reviewer results disagree');
        }
        metrics[judge + 'Elo'] = r.elo;
        metrics[judge + 'Mean'] = r.mean;
        sum += r.elo;
      }
      if (!Number.isFinite(sum + average.mean) || Math.abs(average.mean - sum / 4) > 1e-6) throw new Error('AAAWorld: invalid Elo average');
      // Table B4 reports seven opponents for the Easy entrants and ten for
      // the two who entered Challenge as well. It fits Challenge Elo separately.
      metrics.opponents = challenge.has(model) ? 10 : 7;
      if (challenge.has(model)) {
        if (model === 'GPT-6 Astra' && metrics.challengeRa === 41.85) metrics.challengeElo = 1428.4;
        else if (model === 'Opus 5.5' && metrics.challengeRa === 46.71) metrics.challengeElo = 1570.7;
        else throw new Error('AAAWorld: changed Challenge roster');
      }
      return { model, setting: 'Single-round', harness: 'OpenCode', score: v[2], low: v[3], high: v[4], metrics };
    });
  },
};
export default board;
