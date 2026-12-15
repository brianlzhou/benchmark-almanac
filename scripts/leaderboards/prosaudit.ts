import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { notModel } from '../lib/not-models.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://download.zerospeech.com/leaderboards/prosAudit.json';
const tasks = { protosyntax: 'Protosyntax', lexical: 'Lexical' };
const sizes = { protosyntax: { test: 2355, dev: 262 }, lexical: { test: 2330, dev: 259 } };
type Task = keyof typeof tasks;
type Split = 'test' | 'dev';
type Cell = { score: number; n: number; std: number };
type Entry = {
  model_id: string;
  submission_id: string;
  submission_date: string;
  details: { train_set: string; gpu_budget: string; parameters: Record<string, unknown> };
  publication: { paper_url: string; team_name: string; author_short: string };
  scores: Record<Task, Record<Split, Cell>>;
};

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  trainingHours: { name: 'Training GPU hours', unit: 'hours', note: 'GPU hours used to train the language model.' },
};
const columns = (Object.keys(tasks) as Task[]).flatMap(task =>
  (['test', 'dev'] as const).map(split => {
    const key = task + (split === 'test' ? 'Test' : 'Dev');
    const name = tasks[task] + (split === 'test' ? ' test' : ' development');
    parts[key] = { name, group: split === 'test' ? 'Test' : 'Development', unit: '%', better: 'higher' };
    stats[key + 'N'] = { name: name + ' pairs', unit: 'count' };
    stats[key + 'Std'] = {
      name: name + ' standard deviation', unit: '%',
      note: 'The sample standard deviation of the binary outcomes in percentage points.',
    };
    return { task, split, key };
  }),
);

// ProsAudit §2.1.3 gives each pair either 0 or 1. At these split sizes, a
// four-decimal rate identifies at most one possible number of correct pairs.
// Cross-check it against the independently reported sample standard deviation.
function correct({ score, n, std }: Cell, expected: number): number {
  if (n !== expected || !Number.isFinite(score) || score < 0 || score > 1 || !Number.isFinite(std)) {
    throw new Error('Review ProsAudit sample size or scale');
  }
  const count = Math.round(score * n);
  const sd = Math.sqrt(count * (n - count) / (n * (n - 1)));
  if (Number((count / n).toFixed(4)) !== score || Number(sd.toFixed(4)) !== std) {
    throw new Error('Review ProsAudit accuracy or dispersion');
  }
  return count;
}

export default {
  benchmark: 'prosaudit',
  url: 'https://zerospeech.com/tasks/task_4/results/#slm-prosody',
  feed,
  host: 'ZeroSpeech',
  terms: 'ZeroSpeech publishes the Task 4 leaderboard and its public JSON archive. This reader uses aggregate results and submission credits.',
  headline: 'We calculate accuracy across all 4,685 test pairs. Each published accuracy and sample size identifies a unique count of correct answers. We add those counts for 2,355 protosyntax pairs and 2,330 lexical pairs. Development scores appear separately.',
  parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = JSON.parse(await fetchText(feed)) as { data: Entry[] };
    if (!Array.isArray(data) || data.length < 8) throw new Error('Incomplete ProsAudit leaderboard');
    const ids = new Set<string>();
    return data.map(r => {
      const p = r.publication;
      if (![r.model_id, r.submission_id, p?.author_short, p?.team_name].every(x => typeof x === 'string' && x.trim()) ||
          notModel(r.submission_id) || notModel(r.model_id) || Object.keys(r.details.parameters).length !== 0 ||
          ids.has(r.model_id) || !/^\d{4}-\d\d-\d\dT/.test(r.submission_date) ||
          Object.keys(r.scores).sort().join() !== 'lexical,protosyntax') {
        throw new Error('Review ProsAudit identity, submission or tasks');
      }
      ids.add(r.model_id);
      const date = r.submission_date.slice(0, 10);
      if (new Date(date).toISOString().slice(0, 10) !== date) throw new Error('Invalid ProsAudit date');
      const metrics: Record<string, number> = {};
      let hits = 0;
      for (const { task, split, key } of columns) {
        const cell = r.scores[task][split];
        const count = correct(cell, sizes[task][split]);
        if (split === 'test') hits += count;
        metrics[key] = cell.score * 100;
        metrics[key + 'N'] = cell.n;
        metrics[key + 'Std'] = cell.std * 100;
      }
      const budget = r.details.gpu_budget;
      if (budget !== '-') {
        if (!/^\d+(?:\.\d+)?$/.test(budget) || !Number.isFinite(Number(budget))) {
          throw new Error('Review ProsAudit GPU hours');
        }
        metrics.trainingHours = Number(budget);
      }
      const row: LeaderboardRow = {
        model: r.submission_id + ' (' + r.model_id + ')',
        submitter: p.team_name,
        setting: r.details.train_set ? 'Trained on ' + r.details.train_set : undefined,
        date, metrics,
        score: 100 * hits / (sizes.protosyntax.test + sizes.lexical.test),
      };
      if (p.paper_url?.startsWith('https://')) row.link = p.paper_url;
      return row;
    });
  },
} satisfies Leaderboard;
