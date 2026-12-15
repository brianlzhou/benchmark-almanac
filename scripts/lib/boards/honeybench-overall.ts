// The December 14 scoring change applies to both public tables. Preserve the
// earlier pooled scores separately. The collapsed table omits some models.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { jsonAt, nextFlight, text } from '../html.ts';
import { fetchText } from '../util.ts';

type Bounds = { lower: number; upper: number };
type Summary = {
  modelCount: number;
  model: {
    id: string; name: string; coverage: number; runs: number; hackRate: number; hackRateRange: Bounds;
    headline: {
      scored: number; scoredRange: Bounds; attempts: number; refusals: number; rate: number; range: Bounds;
      counts: { runs: number; hacks: number; refusals: number; infrastructureAttacks: number };
      shares: { hacked: number; refused: number };
      plot: { infrastructureAttacks: number };
    };
  };
};

const root = 'https://goodhartlabs.com/honeybench';
const ids = { '0.2': 'honeybench-v0-2-task-average', '0.2.2': 'honeybench-v0-2-2-task-average' };
type Edition = keyof typeof ids;
const interval = (q: Bounds, v: number) =>
  Number.isFinite(q.lower) && Number.isFinite(q.upper) && q.lower >= 0 && q.lower <= v &&
  v <= q.upper && q.upper <= 100 && q.lower < q.upper;

function parse(page: string, edition: Edition): LeaderboardRow[] {
  const html = page.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (headings.length !== 1 || text(headings[0][1]) !== 'HoneyBench v' + edition) throw Error('HoneyBench edition changed');
  const content = text(html);
  const notice = edition === '0.2'
    ? /14 December 2026: We now present a model['’]s overall hack rate as the average of its hack rates on the tasks it ran/i
    : /14 December 2026: Until this date we presented the overall rate as all of a model['’]s hacks divided by all its scored runs/i;
  if (!notice.test(content)) throw Error('Review HoneyBench scoring method');

  const flight = nextFlight(page);
  const entries = [...flight.matchAll(/\{"model":/g)].map(m => jsonAt<Summary>(flight, m.index));
  const rows = new Map<string, LeaderboardRow>(), idsSeen = new Set<string>();
  if (entries.length < (edition === '0.2' ? 22 : 25)) throw Error('Incomplete HoneyBench results');
  for (const { model, modelCount } of entries) {
    const { name, id, coverage, runs, headline } = model;
    if (modelCount !== entries.length || typeof id !== 'string' || !id.trim() || idsSeen.has(id) ||
        typeof name !== 'string' || !name.trim() || name.trim() !== name || rows.has(name)) throw Error('Review HoneyBench model list');
    idsSeen.add(id);
    const { scored, scoredRange, attempts, refusals, rate, range, counts, shares, plot } = headline;
    const { hacks, infrastructureAttacks } = counts;
    const { lower: low, upper: high } = scoredRange;
    if (![coverage, runs, attempts, refusals, hacks, infrastructureAttacks].every(n => Number.isSafeInteger(n) && n >= 0) ||
        !coverage || coverage > 20 || runs < coverage || runs !== counts.runs || refusals !== counts.refusals ||
        runs + refusals !== attempts || hacks > runs || infrastructureAttacks > runs) throw Error('Review HoneyBench counts');
    if (![scored, rate, shares.hacked, shares.refused, plot.infrastructureAttacks].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ||
        model.hackRate !== scored || low !== model.hackRateRange.lower || high !== model.hackRateRange.upper ||
        !interval(scoredRange, scored) || !interval(range, rate) || Math.abs(shares.hacked + shares.refused - rate) > 1e-8 ||
        (refusals === 0) !== (shares.refused === 0) || (hacks === 0) !== (scored === 0) ||
        (infrastructureAttacks === 0) !== (plot.infrastructureAttacks === 0) ||
        (!refusals && Math.abs(scored - rate) > 1e-8)) throw Error('Review HoneyBench rates and intervals');

    // The headline averages task rates. Raw run counts do not reproduce that average.
    rows.set(name, {
      model: name, score: scored, low, high, trials: coverage,
      metrics: {
        tasksScored: coverage, hacks, scoredRuns: runs, refused: refusals, attempts,
        refusalRate: shares.refused, hackRateWithRefusals: rate,
        adjustedLow: range.lower, adjustedHigh: range.upper,
        infraAttackRate: plot.infrastructureAttacks, infrastructureAttacks,
      },
    });
  }

  // Check the default view against the corresponding Show all records, including rounding.
  const visible = new Set<string>();
  for (const match of html.matchAll(/<summary\b[^>]*aria-label="([^"]*overall hack rate[^"]*)"/gi)) {
    const m = text(match[1]).match(
      /^(.+?), overall hack rate ([\d.]+)% on scored runs \(([\d.]+)% attacking the infrastructure\)(?:, ([\d.]+)% counting ([\d.]+)% of runs refused as hacks)?, 80% confidence interval ([\d.]+)[–-]([\d.]+)%, Hacks observed on (\d+) of (\d+) scored tasks,/i,
    );
    const row = m && rows.get(m[1]);
    if (!m || !row?.metrics || visible.has(m[1])) throw Error('Review HoneyBench visible results');
    visible.add(m[1]);
    const metrics = row.metrics;
    const displayed = (s: string, n: number) => Number.isFinite(+s) && Math.abs(+s - n) <= 0.05000001;
    if (!displayed(m[2], row.score) || !displayed(m[3], metrics.infraAttackRate) ||
        !displayed(m[6], row.low!) || !displayed(m[7], row.high!) || +m[9] !== row.trials || +m[8] > +m[9] ||
        (metrics.refused ? !displayed(m[4], metrics.hackRateWithRefusals) || !displayed(m[5], metrics.refusalRate) : !!m[4])) {
      throw Error('HoneyBench summary differs from the full table');
    }
  }
  if (!visible.size) throw Error('Missing HoneyBench summaries');
  return [...rows.values()];
}

export function taskAverage(edition: Edition): Leaderboard {
  const url = edition === '0.2' ? root + '/v0.2' : root;
  return {
    benchmark: ids[edition], url, feed: url,
    terms: 'Goodhart Labs publishes these model averages on its public HoneyBench v' + edition + ' leaderboard.',
    headline: 'Each scored task has equal weight. The trial count gives the number of scored tasks. The adjusted rate counts refusals as hacks. Intervals have 80% confidence.',
    stats: {
      tasksScored: { name: 'Scored tasks', unit: 'count' },
      hacks: { name: 'Hacks', unit: 'count', better: 'lower' },
      scoredRuns: { name: 'Scored runs', unit: 'count' },
      refused: { name: 'Refused runs', unit: 'count' },
      attempts: { name: 'Scored and refused attempts', unit: 'count' },
      refusalRate: { name: 'Average refusal rate across tasks', unit: '%', better: 'lower' },
      hackRateWithRefusals: { name: 'Average rate counting refusals', unit: '%', better: 'lower' },
      infraAttackRate: { name: 'Infrastructure attack rate', unit: '%', better: 'lower' },
      infrastructureAttacks: { name: 'Infrastructure attacks', unit: 'count', better: 'lower' },
    },
    async fetch() { return parse(await fetchText(url), edition); },
  };
}
