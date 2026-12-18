import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { csvBoard, requireBoard as check, value } from '../lib/boards/published-rankings.ts';
import { fetchText, today } from '../lib/util.ts';

const id = 'clarification-challenge';
const site = 'https://serval-uni-lu.github.io/clarification-competition/';
const feed = site + 'data/private-leaderboard.csv';
const validation = site + 'data/leaderboard.csv';
const model = 'openai/gpt-4.1-mini';
const header = 'track,algorithm,model,tds,pass_at_1,ndcg,clarification_rate,over_asking_rate,avg_cost_usd,team,date,evaluated_at,submission_url,is_baseline,';
const baselines = ['LLMClarification', 'Okanagan', 'ClarifyGPT'];
const percent = (s: string) => { value(s, 0, 1); return Number(s + 'e2'); };

function entries(csv: string, final: boolean) {
  const seen = new Set<string>();
  const rows = csvBoard(csv, header + (final ? 'status,confirmed,tds_std,ndcg_std' : 'confirmed,status')).map(r => {
    const name = r.algorithm;
    check(r.track === 'main' && r.model === model && r.status === '' && /^true$/i.test(r.confirmed), 'track, model or confirmation');
    check(/^[\w-]+$/.test(name) && !seen.has(name), 'missing or repeated clarification algorithm');
    seen.add(name);
    const baseline = baselines.includes(name);
    check(r.is_baseline === String(baseline) && (baseline ? !r.team : !!r.team && r.team.trim() === r.team), 'team or baseline');
    const folder = baseline ? 'baselines' : 'algorithms';
    const prefix = 'https://github.com/serval-uni-lu/clarification-competition/tree/main/clarify/' + folder + '/';
    check(r.submission_url.startsWith(prefix) && /^[\w-]+\.py$/.test(r.submission_url.slice(prefix.length)), 'submission source');
    check(/^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.evaluated_at.startsWith(r.date + 'T') &&
      /T\d\d:\d\d:\d\d\+00:00$/.test(r.evaluated_at) && Number.isFinite(Date.parse(r.evaluated_at)) &&
      new Date(r.evaluated_at).toISOString().slice(0, 10) === r.date, 'evaluation date');
    const tds = value(r.tds, 0, 1);
    check(tds <= value(r.pass_at_1, 0, 1), 'discounted success exceeds pass rate');
    const cost = value(r.avg_cost_usd, 0, Number.MAX_SAFE_INTEGER);
    check(cost > 0, 'review free or missing cost');
    return {
      name, baseline, team: r.team, date: r.date, link: r.submission_url, tds, cost,
      ndcg: value(r.ndcg, 0, 1), pass: percent(r.pass_at_1),
      clarify: percent(r.clarification_rate), overAsk: percent(r.over_asking_rate),
      tdsStd: final ? value(r.tds_std, 0, 1) : 0, ndcgStd: final ? value(r.ndcg_std, 0, 1) : 0,
    };
  });
  check(baselines.every(b => seen.has(b)), 'organizer baselines');
  return rows;
}

type Entry = ReturnType<typeof entries>[number];
const order = (a: Entry, b: Entry) => b.tds - a.tds || b.ndcg - a.ndcg;

// The organizers compare each entrant with the first member of each group.
// A chain of overlapping deviations must not turn into a single tie.
function ranks(entries: Entry[]) {
  const sorted = [...entries].sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
  const best = sorted.find(e => e.baseline)!;
  const leaders: Entry[] = [];
  const places = new Map<string, number>();
  for (const e of sorted) {
    if (e.baseline || order(e, best) > 0) continue;
    const group = leaders.findIndex(a => Math.abs(a.tds - e.tds) <= Math.min(a.tdsStd, e.tdsStd) &&
      Math.abs(a.ndcg - e.ndcg) <= Math.min(a.ndcgStd, e.ndcgStd));
    places.set(e.name, group < 0 ? leaders.push(e) : group + 1);
  }
  return places;
}

export function challengeResults(testCSV: string, developmentCSV: string, retrieved: string) {
  const test = entries(testCSV, true);
  const development = entries(developmentCSV, false);
  const finalRanks = ranks(test);
  const devRanks = ranks(development);
  const rows: LeaderboardRow[] = test.map(e => {
    const place = finalRanks.get(e.name);
    return {
      model, harness: e.name, setting: e.baseline ? 'Organizer baseline' : undefined,
      submitter: e.team || undefined, date: e.date, link: e.link, verified: true,
      score: e.tds, cost: e.cost, preserveSourceNumbers: true, preserveCostPrecision: true,
      metrics: {
        ndcg: e.ndcg, pass: e.pass, clarify: e.clarify, overAsk: e.overAsk, tdsStd: e.tdsStd, ndcgStd: e.ndcgStd,
        ...(place === undefined ? {} : { place }),
      },
    };
  });
  const table: MeasureTable = {
    key: 'public-validation', title: 'Public validation results', source: validation,
    locator: 'Public validation leaderboard, main track', retrieved,
    condition: 'The organizers confirmed these runs on 770 public task descriptions. All systems use GPT-4.1 mini.',
    note: 'The source file gives each submission link. Organizers leave baselines and entries below the strongest baseline unranked.',
    columns: [
      { name: 'TDS', definition: 'Success discounted by the number of clarification turns.', kind: 'score', better: 'higher', unit: 'score' },
      { name: 'nDCG', definition: 'Quality of the questions in the order asked.', kind: 'score', better: 'higher', unit: 'score' },
      { name: 'Pass@1', definition: 'First solutions that pass the tests.', kind: 'score', better: 'higher', unit: '%' },
      { name: 'Clarification', definition: 'Tasks where the system asks at least one question.', kind: 'stat', better: 'higher', unit: '%' },
      { name: 'Over-asking', definition: 'Sufficiently specified tasks where the system asks a question.', kind: 'stat', better: 'lower', unit: '%' },
      { name: 'Mean cost', definition: 'Average API cost per task in US dollars.', kind: 'stat', better: 'lower', unit: 'usd' },
      { name: 'Place', definition: 'Competition rank on the public validation set.', kind: 'stat', better: 'lower', unit: 'count' },
    ],
    rows: development.map(e => ({
      label: e.name, setting: (e.team || 'Organizer baseline') + ' · ' + e.date,
      values: [e.tds, e.ndcg, e.pass, e.clarify, e.overAsk, e.cost, devRanks.get(e.name) ?? null],
    })),
  };
  // Keep both spreads in a supporting table without ranking
  // systems on their standard deviations in the leaderboard controls.
  const uncertainty: MeasureTable = {
    key: 'test-deviations', title: 'Variation across private test runs', source: feed,
    locator: 'Private test leaderboard, standard deviations', retrieved,
    condition: 'The organizers use both standard deviations when assigning shared places. Zero means the reported deviation is zero.',
    columns: [
      { name: 'TDS SD', definition: 'Standard deviation of turn-discounted success.', kind: 'stat', better: null, unit: 'score' },
      { name: 'nDCG SD', definition: 'Standard deviation of question quality.', kind: 'stat', better: null, unit: 'score' },
    ],
    rows: test.map(e => ({ label: e.name, setting: e.team || 'Organizer baseline', values: [e.tdsStd, e.ndcgStd] })),
  };
  return { rows, tables: { [id]: [table, uncertainty] } };
}

const published = [
  'AnchorVerify', 'AssumptionDrivenClarification', 'ClariBridge', 'ContractFirstClarifier',
  'ContrastiveClarifier', 'CrossCheckClarification', 'DecisionClarifier', 'DistilledClarifier',
  'EvidenceGuidedRepairClarifier', 'FlowChartClarify', 'ForesightClarification', 'InfoGainClarifier',
  'Kloer', 'LAASeR_Contract', 'Omega', 'Qlarify', 'ReqClarifyClarification', 'ReqForge',
  'SHWClarifier', 'SoftSecAdaptive', 'StructuredClarifier', 'WSEClarifier', 'WitnessProbe', 'ZarutskiyClarifier',
];

export async function readChallenge(get: (url: string) => Promise<string>, retrieved: string) {
  const config = JSON.parse(await get(site + 'data/competition.json'));
  check(config.private_results_published === true && config.multiple_tracks_enabled === false, 'test availability or tracks');
  const rules = (config.faq as { answer: string }[] | undefined)?.map(item => item.answer) ?? [];
  check(rules.some(s => s.includes('mean TDS, then mean nDCG') && s.includes('both metrics tie') && s.includes('standard deviation')) &&
    rules.some(s => s.includes('baselines are never ranked') && s.includes('below the strongest baseline')), 'competition rank rules');
  const snapshot = challengeResults(await get(feed), await get(validation), retrieved);
  check(published.every(name => snapshot.rows.some(row => row.harness === name)) &&
    snapshot.rows.length === published.length + baselines.length, 'final competition roster');
  check(snapshot.tables[id][0].rows.length >= 25, 'validation coverage');
  return snapshot;
}

async function load(retrieved: string) {
  return readChallenge(url => fetchText(url, { redirect: 'error' }, 1), retrieved);
}

const board: Leaderboard = {
  benchmark: id, url: site + '#leaderboard', feed,
  terms: 'The organizers publish both result CSVs on their competition site. The repository uses the MIT license. The site returns 404 for robots.txt.',
  headline: 'Mean turn-discounted success on the private test set. All systems use GPT-4.1 mini. The organizers break ties with nDCG and allow shared places.',
  harnesses: 'system', aliases: { [model]: 'gpt-4-1-mini' },
  verified: 'confirmed by the competition organizers',
  stats: {
    ndcg: { name: 'Question quality (nDCG)', unit: 'score', better: 'higher' },
    pass: { name: 'Pass@1', unit: '%', better: 'higher' },
    clarify: { name: 'Clarification rate', unit: '%', better: 'higher' },
    overAsk: { name: 'Over-asking rate', unit: '%', better: 'lower' },
    place: { name: 'Competition place', unit: 'count', better: 'lower',
      note: 'Baselines and entries below the strongest baseline have no place. Ties require both means to fall within both standard deviations.' },
  },
  fetchWithTables: (_, retrieved) => load(retrieved),
  async fetch() { return (await load(today())).rows; },
};
export default board;
