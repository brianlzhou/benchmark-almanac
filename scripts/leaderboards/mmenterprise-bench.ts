// The README now shows just k=10. Its old second table used k=50 with the same 2B
// retriever. Neither table used oracle evidence. The moderated feed names each run.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { observe } from '../lib/feed-fields.ts';

const feed = 'https://huggingface.co/datasets/MMEnterprise-Bench/leaderboard-results/raw/main/results.jsonl';
const metricsUrl = 'https://huggingface.co/datasets/MMEnterprise-Bench/baselines/raw/main/metrics.json';
const tasks = {
  Extraction: 268, Attribution: 80, Computation: 310, Comparison: 212,
  Interpretation: 232, 'Cross-source': 212, Temporal: 212, Unanswerability: 87,
};
const categories = { ER: 1102, CR: 424, UNS: 87 };
const statuses = { answerable: 1526, unanswerable: 87 };
const categoryNames: Record<string, string> = { ER: 'Evidence Reasoning', CR: 'Conflict Resolution', UNS: 'Unanswerability' };
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  reported: { name: 'Accuracy in the data file', unit: '%', note: 'The source file rounds to two decimals. The leaderboard uses counts to avoid rounding twice.' },
  correct: { name: 'Correct answers', unit: 'count', better: 'higher' },
  questions: { name: 'Questions', unit: 'count' },
  missing: { name: 'Missing predictions', unit: 'count', better: 'lower', note: 'Includes inputs the model could not process. These count as incorrect.' },
  graded: { name: 'Graded answers', unit: 'count' },
  unsupported: { name: 'Inputs over the context limit', unit: 'count', better: 'lower' },
};
const groups = [
  ['tasks', 'Task type', tasks], ['categories', 'Category', categories], ['answerability', 'Answerability', statuses],
] as const;
for (const [key, group, sizes] of groups) {
  for (const [part, n] of Object.entries(sizes)) {
    const name = categoryNames[part] ?? part[0].toUpperCase() + part.slice(1);
    const id = key + '.' + part;
    parts[id] = { name, group, note: n.toLocaleString('en-US') + ' questions.' };
    stats[id + '.reported'] = { name: group + ' · ' + name + ' in the data file', unit: '%' };
    stats[id + '.correct'] = { name: group + ' · ' + name + ' correct', unit: 'count', better: 'higher' };
    stats[id + '.n'] = { name: group + ' · ' + name + ' questions', unit: 'count' };
  }
}

type Count = { n: number; correct: number };
type Split = Record<string, Count & { accuracy: number }>;
type Baseline = Count & {
  label: string; model: string; model_id: string; retriever: string; k: number; graded: number;
  unsupported: number; accuracy: number; per_task: Split; per_category: Split; per_answer_status: Split;
};
type Release = { n_questions: number; judge: string; conditions: Baseline[] };
type Entry = {
  id: string; model: string; date: string; organization: string; link: string; setting: string;
  source: string; judge: string; overall: number; missing: number; notes: string; hidden: unknown;
  counts: { overall: Count; tasks: Record<string, Count>; categories: Record<string, Count> };
  tasks: Record<string, number>; categories: Record<string, number>; answerability: Record<string, number>;
  evidence_modality: unknown; evidence_count: unknown; retrieval_recall: unknown;
};

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('MMEnterprise-Bench: check ' + field);
}

function checkAccuracy(count: Count, n: number, pct: number, field: string) {
  check(count?.n === n && Number.isInteger(count.correct) && count.correct >= 0 && count.correct <= n &&
    Number.isFinite(pct) && Math.abs(pct - 100 * count.correct / n) <= 0.005000001, field);
}

function readMetrics(row: Entry, baseline?: Baseline) {
  const { overall, categories: cats, tasks: byTask } = row.counts;
  checkAccuracy(overall, 1613, row.overall, 'overall accuracy');
  check(Number.isInteger(row.missing) && row.missing >= 0 && overall.correct + row.missing <= overall.n, 'missing predictions');
  const metrics: Record<string, number> = { reported: row.overall, correct: overall.correct, questions: overall.n, missing: row.missing };
  if (baseline) {
    check(baseline.correct === overall.correct && baseline.n === overall.n && baseline.accuracy === row.overall &&
      baseline.unsupported === row.missing && baseline.graded + baseline.unsupported === overall.n, 'baseline totals');
    metrics.graded = baseline.graded;
    metrics.unsupported = baseline.unsupported;
  }
  for (const [key, , sizes] of groups) {
    const ref = key === 'tasks' ? baseline?.per_task : key === 'categories' ? baseline?.per_category : baseline?.per_answer_status;
    const counts: Record<string, Count> = key === 'answerability' ? {
      answerable: { n: cats.ER.n + cats.CR.n, correct: cats.ER.correct + cats.CR.correct },
      unanswerable: cats.UNS,
    } : row.counts[key];
    check(Object.keys(row[key]).length === Object.keys(sizes).length &&
      Object.keys(counts).length === Object.keys(sizes).length, key + ' fields');
    let correct = 0;
    for (const [part, n] of Object.entries(sizes)) {
      const id = key + '.' + part, pct = row[key][part], count = counts[part];
      checkAccuracy(count, n, pct, id);
      const match = ref?.[key === 'categories' ? categoryNames[part] : part];
      if (baseline) check(match?.n === n && match.correct === count.correct && match.accuracy === pct, id + ' baseline');
      metrics[id] = 100 * count.correct / n;
      metrics[id + '.reported'] = pct;
      metrics[id + '.correct'] = count.correct;
      metrics[id + '.n'] = count.n;
      correct += count.correct;
    }
    check(correct === overall.correct, key + ' total');
  }
  check(cats.UNS.correct === byTask.Unanswerability.correct &&
    cats.CR.correct === byTask['Cross-source'].correct + byTask.Temporal.correct, 'category membership');
  return metrics;
}

// Match the leaderboard's count-based ranking. Rounding the already rounded
// 77.25 in the feed gives 77.3, but 1,246 / 1,613 is 77.2% at one decimal.
// Retain the percentages in the file as well as the exact counts.
export function parseMMEnterprise(text: string, release: Release): LeaderboardRow[] {
  check(release.n_questions === 1613 && release.judge === 'gpt-5.6-luna' && release.conditions.length === 60, 'edition');
  const paper = new Map<string, Baseline>();
  const models = new Map<string, string>();
  for (const b of release.conditions) {
    const id = 'paper_' + b.model + '_' + b.retriever + '_k' + b.k;
    check(['2b', '8b'].includes(b.retriever) && [10, 50, 100].includes(b.k) && !paper.has(id), 'retrieval grid');
    check(b.model_id && b.label && (!models.has(b.label) || models.get(b.label) === b.model_id), 'checkpoint');
    models.set(b.label, b.model_id);
    paper.set(id, b);
  }
  check(models.size === 10 && new Set(models.values()).size === 10, 'baseline models');
  const visible: Entry[] = [], results: LeaderboardRow[] = [], ids = new Set<string>(), keys = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row: Entry = JSON.parse(line);
    if (/^(true|yes|1)$/i.test(String(row.hidden).trim())) continue;
    check(row.hidden === false && row.id && !ids.has(row.id), 'visibility or duplicate ID');
    ids.add(row.id);
    const b = paper.get(row.id);
    if (b) {
      check(row.source === 'paper' && row.model === b.label && row.judge === release.judge &&
        row.notes.includes('(' + b.model_id + ')') &&
        row.setting === 'Released retrieval ' + b.retriever.toUpperCase() + ' · k=' + b.k, 'paper protocol');
      paper.delete(row.id);
    } else {
      check(row.source === 'community' && row.judge === release.judge &&
        /^(Released retrieval [28]B · k=(10|50|100)|Own retrieval|Other \/ full workspace)$/.test(row.setting), 'submission protocol');
    }
    check(row.model.trim() && row.organization.trim() && /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
      new Date(row.date).toISOString().slice(0, 10) === row.date, 'entry metadata');
    check(!row.link || /^https:\/\/[^\s<>]+$/.test(row.link), 'result link');
    check(row.evidence_modality == null && row.evidence_count == null && row.retrieval_recall == null, 'additional evidence measures');
    const key = JSON.stringify([row.model, row.setting]);
    check(!keys.has(key), 'ambiguous model and retrieval setting');
    keys.add(key);
    visible.push(row);
    const metrics = readMetrics(row, b);
    results.push({ model: row.model, setting: row.setting, score: 100 * metrics.correct / metrics.questions,
      preserveScorePrecision: true, date: row.date, submitter: row.organization, link: row.link || undefined, metrics });
  }
  check(!paper.size, 'missing paper configurations');
  // Expose only visible JSONL records to the field watch, which expects a JSON array.
  observe(feed, JSON.stringify(visible));
  return results;
}

const board: Leaderboard = {
  benchmark: 'mmenterprise-bench', url: 'https://huggingface.co/spaces/MMEnterprise-Bench/leaderboard',
  feed, parts, stats, exactMetrics: Object.keys(parts),
  terms: 'The MMEnterprise-Bench authors publish the moderated results under MIT and the baseline counts under CC BY 4.0.',
  async fetch() {
    return parseMMEnterprise(await fetchText(feed), JSON.parse(await fetchText(metricsUrl)));
  },
};
export default board;
