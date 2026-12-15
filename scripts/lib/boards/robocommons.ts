import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { text } from '../html.ts';

type Cell = { rate: number; se: number; succ: number; eps: number };
type Policy = {
  id: string;
  name: string;
  type: string;
  org: string;
  note: string;
  track: string;
  status: string;
  paper: boolean;
  tasks: Record<string, number>;
  scores: Record<string, Cell[]>;
  rating: Record<string, { r: number; se: number }>;
};
// All three comparisons must refer to the same set of repaired tasks.
let pageSnapshot: Promise<string> | undefined;
let scoresSnapshot: Promise<string> | undefined;
type Track = 'droid-kitchen' | 'droid-blocks' | 'libero-520';
export function roboCommons(track: Track): Leaderboard {
  const framework = track.startsWith('libero-') ? 'libero' : track.slice('droid-'.length);
  const label =
    framework === 'libero'
      ? 'LIBERO with a 520-step limit'
      : framework === 'blocks'
        ? 'RoboEval Blocks'
        : 'MolmoSpaces Kitchen';

  const families = [
    'Horizon',
    'Semantic grounding',
    'Articulation & affordance',
    'Clutter',
    'Spatial relations',
    'Overall',
  ];
  const keys = ['horizon', 'semantic', 'articulation', 'clutter', 'spatial', 'overall'];
  // RoboCommons asks readers to compare a longer run only with the same agent's baseline.
  const paired: Record<string, { name: string; unit: string }> = {};
  if (framework === 'libero') {
    paired.rerunOverall = { name: 'Success at 2,000 steps', unit: '%' };
    for (const [j, key] of keys.entries()) {
      const stem = 'rerun' + key[0].toUpperCase() + key.slice(1);
      const name = families[j] + ' at 2,000 steps';
      if (j < 5) paired[stem] = { name, unit: '%' };
      paired[stem + 'SE'] = { name: name + ', standard error', unit: '%' };
      paired[stem + 'Episodes'] = { name: name + ', episodes', unit: 'count' };
      paired[stem + 'Successes'] = { name: name + ', successes', unit: 'count' };
    }
    paired.rerunRating = { name: 'Rating at 2,000 steps', unit: 'rating' };
    paired.rerunRatingSE = { name: 'Rating standard error at 2,000 steps', unit: 'rating' };
  }
  const board: Leaderboard = {
    benchmark: 'robocommons-' + track,
    url: 'https://robo-commons.github.io/leaderboard.html',
    feed: 'https://robo-commons.github.io/static/data/leaderboard.json',
    terms: 'RoboCommons links the score feed as a public JSON download on its leaderboard.',
    headline:
      'RoboCommons reports the share of successful episodes across 100 repaired tasks in ' +
      label +
      '.' +
      (framework === 'libero' ? ' Compare each 2,000-step rerun only with the same agent at 520 steps.' : ''),
    aliases: { 'Qwen3.8-27B': 'qwen-3-8-27b' },
    parts: {
      horizon: { name: 'Horizon', unit: '%', better: 'higher' },
      semantic: { name: 'Semantic grounding', unit: '%', better: 'higher' },
      articulation: { name: 'Articulation & affordance', unit: '%', better: 'higher' },
      clutter: { name: 'Clutter', unit: '%', better: 'higher' },
      spatial: { name: 'Spatial relations', unit: '%', better: 'higher' },
    },
    stats: {
      horizonSE: { name: 'Horizon standard error', unit: '%' },
      horizonEpisodes: { name: 'Horizon episodes', unit: 'count' },
      horizonSuccesses: { name: 'Horizon successes', unit: 'count' },
      semanticSE: { name: 'Semantic grounding standard error', unit: '%' },
      semanticEpisodes: { name: 'Semantic grounding episodes', unit: 'count' },
      semanticSuccesses: { name: 'Semantic grounding successes', unit: 'count' },
      articulationSE: { name: 'Articulation & affordance standard error', unit: '%' },
      articulationEpisodes: { name: 'Articulation & affordance episodes', unit: 'count' },
      articulationSuccesses: { name: 'Articulation & affordance successes', unit: 'count' },
      clutterSE: { name: 'Clutter standard error', unit: '%' },
      clutterEpisodes: { name: 'Clutter episodes', unit: 'count' },
      clutterSuccesses: { name: 'Clutter successes', unit: 'count' },
      spatialSE: { name: 'Spatial relations standard error', unit: '%' },
      spatialEpisodes: { name: 'Spatial relations episodes', unit: 'count' },
      spatialSuccesses: { name: 'Spatial relations successes', unit: 'count' },
      overallSE: { name: 'Overall standard error', unit: '%' },
      overallEpisodes: { name: 'Overall episodes', unit: 'count' },
      overallSuccesses: { name: 'Overall successes', unit: 'count' },
      ...paired,
      tasks: { name: 'Tasks', unit: 'count' },
      rating: { name: 'RoboCommons difficulty-adjusted rating', unit: 'rating', better: 'higher' },
      ratingSE: { name: 'Rating standard error', unit: 'rating' },
    },
    harnesses: 'system',
    async fetch() {
      const page = await (pageSnapshot ??= fetchText(board.url));
      const terms = text(page);
      if (
        !page.includes('href="static/data/leaderboard.json"') ||
        ![
          'All scores are on the repaired versions of the 300 tasks',
          'The DROID and LIBERO tracks use different checkpoints',
          '10 episodes per task on Kitchen and Blocks and 50 on LIBERO',
          'On LIBERO an episode ends after 520 steps',
          '2,000-step limit',
          'compare them with their 520-step row',
        ].every((v) => terms.includes(v))
      )
        throw new Error('Check RoboCommons rerun conditions');
      const data = JSON.parse(await (scoresSnapshot ??= fetchText(board.feed)));
      if (
        data.results !== 'repaired' ||
        JSON.stringify(data.families) !== JSON.stringify(families) ||
        JSON.stringify(data.tracks) !==
          JSON.stringify([
            {
              id: 'droid',
              label: 'DROID setup',
              frameworks: [
                { id: 'kitchen', label: 'MolmoSpaces – Kitchen' },
                { id: 'blocks', label: 'RoboEval – Blocks' },
              ],
            },
            { id: 'libero', label: 'LIBERO', frameworks: [{ id: 'libero', label: 'LIBERO' }] },
          ]) ||
        !Array.isArray(data.rows) ||
        data.episodes.paper !== 0 ||
        data.episodes.since !== data.episodes.total
      )
        throw new Error('Check RoboCommons leaderboard version');
      const seen = new Set<string>();
      const labels = new Set<string>();
      const extra: Policy[] = [];
      const scoresByPolicy = new Map<string, Record<string, number>>();
      let total = 0;
      const result: LeaderboardRow[] = [];
      for (const row of data.rows as Policy[]) {
        const lib = row.track === 'libero';
        if (
          !row.id ||
          seen.has(row.id) ||
          !row.name?.trim() ||
          row.name !== row.name.trim() ||
          labels.has(row.track + ':' + row.name) ||
          (!lib && row.track !== 'droid') ||
          row.status !== 'complete' ||
          row.paper !== false ||
          !['Agent', 'VLA', 'WAM'].includes(row.type)
        )
          throw new Error('Check policy, track or rerun');
        seen.add(row.id);
        labels.add(row.track + ':' + row.name);
        const longer = row.name.endsWith(' (2000 steps)');
        if (
          longer !== row.id.endsWith('_h2k@libero') ||
          longer !== row.note.includes('2000-step episode limit') ||
          (longer && (!lib || row.type !== 'Agent')) ||
          (lib && !longer && row.type === 'Agent' && !row.note.includes('520-step episode limit'))
        )
          throw new Error('Check LIBERO step budget');
        if (longer) extra.push(row);
        const expected = lib ? ['libero'] : ['blocks', 'kitchen'];
        if (Object.keys(row.scores).sort().join() !== expected.join()) throw new Error('Wrong framework');
        for (const k of expected) {
          const scores = row.scores[k],
            rating = row.rating[k];
          if (
            scores.length !== 6 ||
            row.tasks[k] !== 100 ||
            !Number.isFinite(rating.r) ||
            !Number.isFinite(rating.se) ||
            rating.se < 0
          )
            throw new Error('Missing tasks, family or rating');
          const metrics: Record<string, number> = { tasks: row.tasks[k], rating: rating.r, ratingSE: rating.se };
          let successes = 0,
            episodes = 0;
          for (const [index, c] of scores.entries()) {
            const p = c.succ / c.eps;
            const budget = (row.type === 'Agent' ? 3 : lib ? 50 : 10) * (index < 5 ? 20 : 100);
            if (
              !Number.isInteger(c.succ) ||
              c.succ < 0 ||
              !Number.isInteger(c.eps) ||
              c.eps < 1 ||
              c.eps > budget ||
              c.succ > c.eps ||
              !Number.isFinite(c.rate) ||
              !Number.isFinite(c.se) ||
              c.rate < 0 ||
              c.rate > 100 ||
              c.se < 0 ||
              Math.abs(c.rate - p * 100) > 0.050001 ||
              Math.abs(c.se - Math.sqrt((p * (1 - p)) / c.eps) * 100) > 0.050001
            )
              throw new Error('Inconsistent success count, rate or uncertainty');
            if (index < 5) {
              successes += c.succ;
              episodes += c.eps;
              metrics[keys[index]] = c.rate;
            } else if (successes !== c.succ || episodes !== c.eps) throw new Error('Family totals differ from overall');
            metrics[keys[index] + 'SE'] = c.se;
            metrics[keys[index] + 'Episodes'] = c.eps;
            metrics[keys[index] + 'Successes'] = c.succ;
          }
          total += episodes;
          if (k === 'libero') scoresByPolicy.set(row.id, metrics);
          if (k !== framework || longer) continue;
          const score = scores[5].rate;
          const base = { score, metrics, submitter: 'RoboCommons' };
          if (row.type === 'Agent') {
            const named = row.name.match(/^(.+) \+ (Qwen3\.8-27B)$/);
            if (!row.org || (!named && row.name !== 'Claude Opus 5.5 (as policy)'))
              throw new Error('Review agent attribution');
            result.push({
              ...base,
              model: named?.[2] ?? 'Claude Opus 5.5',
              harness: named?.[1] ?? 'Claude as policy',
              agentOrg: row.org,
            });
          } else result.push({ ...base, model: row.name });
        }
      }
      for (const row of extra) {
        const base = row.id.replace('_h2k@libero', '@libero');
        if (
          !data.rows.some(
            (x: Policy) =>
              x.id === base &&
              x.name + ' (2000 steps)' === row.name &&
              x.track === row.track &&
              x.type === row.type &&
              x.org === row.org,
          )
        )
          throw new Error('Rerun without paired baseline');
        const shortRun = scoresByPolicy.get(base);
        const longRun = scoresByPolicy.get(row.id);
        if (!shortRun || !longRun || shortRun.overallEpisodes !== 300 || longRun.overallEpisodes !== 300)
          throw new Error('Check paired LIBERO episode counts');
        if (framework === 'libero') {
          shortRun.rerunOverall = row.scores.libero[5].rate;
          for (const [key, value] of Object.entries(longRun)) {
            if (key === 'tasks') continue;
            const tag = 'rerun' + key[0].toUpperCase() + key.slice(1);
            if (!Object.hasOwn(paired, tag)) throw new Error('Unknown LIBERO measurement');
            shortRun[tag] = value;
          }
        }
      }
      if (total !== data.episodes.total || extra.length < 6 || result.length < (framework === 'libero' ? 19 : 38))
        throw new Error('Incomplete leaderboard');
      return result;
    },
  };
  return board;
}
