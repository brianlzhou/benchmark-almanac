// Stanford lists separate classification, regression and recommendation
// boards. Compare only full twelve-task classification runs with Table 3.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/stanford-star/relbench/main/leaderboard/leaderboard.json';
const paper = 'https://arxiv.org/html/2407.20060';
const TASKS: [string, string, string][] = [
  ['rel-amazon/user-churn', 'amazonUserChurn', 'rel-amazon: user-churn'],
  ['rel-amazon/item-churn', 'amazonItemChurn', 'rel-amazon: item-churn'],
  ['rel-avito/user-visits', 'avitoUserVisits', 'rel-avito: user-visits'],
  ['rel-avito/user-clicks', 'avitoUserClicks', 'rel-avito: user-clicks'],
  ['rel-event/user-repeat', 'eventUserRepeat', 'rel-event: user-repeat'],
  ['rel-event/user-ignore', 'eventUserIgnore', 'rel-event: user-ignore'],
  ['rel-f1/driver-dnf', 'f1DriverDnf', 'rel-f1: driver-dnf'],
  ['rel-f1/driver-top3', 'f1DriverTop3', 'rel-f1: driver-top3'],
  ['rel-hm/user-churn', 'hmUserChurn', 'rel-hm: user-churn'],
  ['rel-stack/user-engagement', 'stackUserEngagement', 'rel-stack: user-engagement'],
  ['rel-stack/user-badge', 'stackUserBadge', 'rel-stack: user-badge'],
  ['rel-trial/study-outcome', 'trialStudyOutcome', 'rel-trial: study-outcome'],
];

const parts: Record<string, BoardPart> = {
  valAverage: { name: 'Validation average AUROC', group: 'Split', unit: '%' },
  ...Object.fromEntries(TASKS.map(([, k, name]) => [k, { name, group: 'Entity classification task', unit: '%' }])),
};

// Table 3 preserves the two original runs, including validation means.
// They differ from the new community runs for the same algorithm family.
const original: LeaderboardRow[] = [
  { model: 'RDL', setting: 'Original paper', link: paper, score: 75.83, metrics: {
    amazonUserChurn: 70.42, amazonItemChurn: 82.81, avitoUserVisits: 66.2, avitoUserClicks: 65.9,
    eventUserRepeat: 76.89, eventUserIgnore: 81.62, f1DriverDnf: 72.62, f1DriverTop3: 75.54,
    hmUserChurn: 69.88, stackUserEngagement: 90.59, stackUserBadge: 88.86, trialStudyOutcome: 68.6,
    valAverage: 76.49,
  } },
  { model: 'LightGBM', setting: 'Original paper', link: paper, score: 63.66, metrics: {
    amazonUserChurn: 52.22, amazonItemChurn: 62.54, avitoUserVisits: 53.05, avitoUserClicks: 53.6,
    eventUserRepeat: 68.04, eventUserIgnore: 79.93, f1DriverDnf: 68.56, f1DriverTop3: 73.92,
    hmUserChurn: 55.21, stackUserEngagement: 63.39, stackUserBadge: 63.43, trialStudyOutcome: 70.09,
    valAverage: 64.18,
  } },
];
type Entry = {
  name: string; date: string; author: string; issue: number; in_context: boolean;
  boards: { binary_classification?: { results: Record<string, number>; mean: number | null; cov: number } };
};
function percent(v: number) {
  if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('RelBench: invalid AUROC');
  return Math.round(v * 1e6) / 1e4;
}
// The maintainer removed #393 after an audit. Keep that run in the historical
// table. Check submission IDs because additions can hide another removal.
const activeIssues = [
  380, 390, 392, 398, 401, 403, 405, 406, 408, 409, 410, 411, 420, 421,
  424, 433, 435, 437, 438, 439, 440, 441, 443, 444, 446, 451, 452,
];
const board: Leaderboard = {
  benchmark: 'relbench', url: 'https://star-project.stanford.edu/relbench/leaderboard/', feed, parts,
  terms: 'Stanford publishes self-reported results in the RelBench repository. Table 3 of arXiv:2407.20060 supplies the original two runs.',
  headline: 'Mean test AUROC across all 12 entity classification tasks. Authors submit predictions to Stanford. The two original paper rows include separate validation averages.',
  async fetch() {
    const entries: Entry[] = JSON.parse(await fetchText(feed));
    const seen = new Set<number>();
    const rows: LeaderboardRow[] = original.map(r => ({ ...r }));
    for (const e of entries) {
      const b = e.boards.binary_classification;
      if (!b || b.mean === null || /^(Random|Majority|Entity Mean|Entity Median)$/i.test(e.name)) continue;
      if (!e.name || !Number.isInteger(e.issue) || e.issue <= 0 || !e.author || !/^\d{4}-\d\d-\d\dT/.test(e.date) ||
          typeof e.in_context !== 'boolean' || b.cov !== 1 || Object.keys(b.results).length !== TASKS.length) {
        throw new Error('RelBench: incomplete entry ' + e.name);
      }
      if (e.issue === 393) throw new Error('RelBench: review the return of archived submission #393');
      if (seen.has(e.issue)) throw new Error('RelBench: duplicate submission #' + e.issue);
      seen.add(e.issue);
      const metrics: Record<string, number> = {};
      let sum = 0;
      for (const [task, key] of TASKS) {
        metrics[key] = percent(b.results[task]);
        sum += b.results[task];
      }
      if (Math.abs(sum / TASKS.length - b.mean) > 1e-7) throw new Error('RelBench: changed task average ' + e.name);
      rows.push({ model: e.name, setting: e.in_context ? 'In-context' : 'Without in-context learning',
        score: percent(b.mean), metrics, date: e.date.slice(0, 10), submitter: e.author,
        link: 'https://github.com/stanford-star/relbench/issues/' + e.issue });
    }
    for (const id of activeIssues) {
      if (!seen.has(id)) throw new Error('RelBench: missing classification submission #' + id);
    }
    return checked(rows, activeIssues.length + original.length);
  },
};
export default board;
