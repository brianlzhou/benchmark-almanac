// The TCSExam-Lite paper covers nine agents. The project's downloadable
// November snapshot supplements eight with all selected attempts. Both
// sources use 20 tasks. These results stay separate from TCSExam-Full.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';

const page = 'https://moonshotai.github.io/TCSExam/';
const feed = page + 'data/lite-index.csv';
const tracks = ['theorem', 'solver', 'construction', 'open'];
const keys = ['theorem', 'solver', 'constructions', 'conjectures'];
const labels = ['Theorem proving', 'Solver engineering', 'Constructions', 'Open conjectures'];
const tasks = [
  ['corners-quasipoly', 'Quasipolynomial corners bounds'],
  ['discrete-bidding-games', 'Discrete bidding games'],
  ['folded-rs-gsb', 'Folded Reed–Solomon list decoding'],
  ['negations-small-depth', 'Subtraction in arithmetic formulas'],
  ['quantum-crypto-algorithmica', 'Pseudorandomness of Forrelation'],
  ['bpp-bpplib', 'One-dimensional bin packing'],
  ['curriculum-itc2007', 'Curriculum-based timetabling'],
  ['maxcut-mqlib', 'Weighted maximum cut'],
  ['mr-roadef2012', 'Machine reassignment'],
  ['qbf-qbfeval', 'Quantified Boolean formulas'],
  ['binary-code-a24-10', 'Binary codes: A(24, 10)'],
  ['ex-c3c4-maxedges', 'Graphs without triangles or 4-cycles'],
  ['kissing-d13', 'Kissing configurations in 13 dimensions'],
  ['ramsey-r46', 'Ramsey constructions: R(4, 6)'],
  ['tsp-gap', 'Metric traveling-salesperson integrality gap'],
  ['log-rank-conjecture', 'The log-rank conjecture'],
  ['evasiveness-graph-properties', 'Evasiveness of graph properties'],
  ['frege-not-pbounded', 'Frege is not polynomially bounded'],
  ['online-matching-random-order', 'Online matching in random arrival order'],
  ['prg-constant-width-robp', 'Pseudorandom generators for width-4 programs'],
] as const;

// Tables 3 and 9, https://arxiv.org/html/2611.07962. Preserve the paper
// harness and effort. The published index weights these tracks 30/30/30/10.
const paper: Record<string, [string, string, number, number[]]> = {
  'Opus 5.5': ['Claude Code 2.1.283', 'max', 1, [80.0, 60.5, 100.4, 0.0, 72.3]],
  'GPT-6 Astra': ['Codex 0.154.0', 'max', 1, [60.0, 63.0, 100.4, 0.0, 67.0]],
  'Kimi K3.1 Pro': ['Kimi Code 0.43.0', 'max', 3, [40.0, 50.0, 88.3, 0.0, 53.5]],
  'Kimi K3': ['Kimi Code 0.43.0', 'max', 3, [33.3, 48.9, 79.8, 0.0, 48.6]],
  'GLM-5.3': ['Claude Code 2.1.257', 'max', 1, [20.0, 46.1, 90.7, 0.0, 47.0]],
  'Qwen3.8 Max (0902)': ['Claude Code 2.1.257', 'max', 1, [20.0, 51.0, 80.3, 0.0, 45.4]],
  'DeepSeek V4.1 Flash 1017': ['Claude Code 2.1.257', 'max', 3, [6.7, 54.3, 80.2, 0.0, 42.4]],
  'Grok 4.6': ['Grok Build 1.0.41', 'xhigh', 1, [20.0, 41.0, 79.3, 0.0, 42.1]],
  'DeepSeek V4.1 Flash 0910': ['Claude Code 2.1.257', 'max', 3, [0.0, 50.4, 79.7, 0.0, 39.0]],
};
// Tables 25–28. The website omits this earlier model snapshot entirely.
const archived = 'DeepSeek V4.1 Flash 0910';
const archivedScores = [0.0, 0.0, 0.0, 0.0, 0.0, 48.5, 47.9, 49.0, 64.6, 42.0, 100.0, 100.7, 97.6, 100.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  attempts: { name: 'Attempts across all tasks', unit: 'count' },
  taskCount: { name: 'Tasks', unit: 'count' },
  provisional: { name: 'Provisional attempts', unit: 'count', note: 'The authors include these attempts pending review.' },
  developmentHours: { name: 'Development budget', unit: 'hours' },
};
for (const [i, key] of keys.entries()) {
  parts[key] = { name: labels[i], group: 'Track', unit: '%' };
  stats[key + 'Points'] = { name: labels[i] + ' contribution', unit: 'index', better: 'higher' };
}
for (const [i, [key, name]] of tasks.entries()) {
  parts[key] = { name, group: labels[Math.floor(i / 5)], unit: '%' };
  for (let j = 1; j <= 3; j++) {
    stats[key + 'Attempt' + j] = { name: name + ' (attempt ' + j + ')', unit: '%', better: 'higher' };
  }
}
type Attempt = { model: string; task: string; track: string; attempt: number; score: number; judge_status: string; adoption: string };
type Results = {
  protocol: string; development_hours: number;
  models: { id: string; label: string; attempts_per_task: number }[];
  tasks: { id: string; track: string }[];
  records: Attempt[];
};
function numeric(s: string): number {
  if (!/^-?\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(+s)) throw new Error('TCSExam-Lite invalid index column');
  return +s;
}
function close(x: number, y: number, precision = 1e-7) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x - y) > precision) throw new Error('TCSExam-Lite results disagree');
}
const board: Leaderboard = {
  benchmark: 'tcsexam-lite', static: 'paper', harnesses: 'system', url: page + '#lite', feed, parts, stats,
  terms: 'Moonshot AI publishes the November 2026 Lite index and attempts. Tables 3, 9 and 25–28 of the TCSExam paper identify the agent configurations and the earlier DeepSeek snapshot.',
  headline: 'The first three tracks each contribute 30% and open conjectures 10%. Construction scores can exceed 100%. The authors mark three Opus 5.5 attempts as provisional.',
  async fetch(): Promise<LeaderboardRow[]> {
    const index = parseCsv(await fetchText(feed));
    const data = await fetchJson<Results>(page + 'data/lite-results.json');
    if (data.protocol !== 'lite-v0.1-final-once' || data.development_hours !== 12 ||
        index.length !== 8 || data.models.length !== 8 || data.tasks.length !== tasks.length ||
        !tasks.every(([key], i) => data.tasks[i].id === key && data.tasks[i].track === tracks[Math.floor(i / 5)])) {
      throw new Error('TCSExam-Lite publisher snapshot changed');
    }
    const selected = data.records.filter(r => {
      if (r.adoption === 'historical_only' || r.adoption === 'pending_replacement_review') return false;
      if (!['selected', 'selected_provisional'].includes(r.adoption) || r.judge_status !== 'completed' || !Number.isFinite(r.score)) {
        throw new Error('TCSExam-Lite unrecognized attempt');
      }
      return true;
    });
    if (selected.length !== 280) throw new Error('TCSExam-Lite selected attempts changed');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of index) {
      const model = r.model_label;
      const source = data.models.find(x => x.id === r.model);
      if (!Object.hasOwn(paper, model) || seen.has(model) || model === archived || source?.label !== model ||
          r.metric_id !== 'tcsexam-index-original-30303010-v0.1' || r.solver_protocol !== 'solver-final-once-v1' ||
          r.solver_reference_id !== 'paper-k3-fixed-260925' || r.suite !== 'lite' || !r.snapshot.startsWith('2026-11-03T')) {
        throw new Error('TCSExam-Lite unsupported model or scoring rule');
      }
      seen.add(model);
      const [version, setting, trials, old] = paper[model];
      const harness = version.replace(/ \d+(?:\.\d+)+$/, '');
      const run = selected.filter(x => x.model === r.model);
      const provisional = run.filter(z => z.adoption === 'selected_provisional').length;
      if (r.status !== (provisional ? 'provisional' : 'adopted') || provisional !== (model === 'Opus 5.5' ? 3 : 0) ||
          numeric(r.tasks) !== 20 || numeric(r.attempts) !== 20 * trials || numeric(r.repetitions_per_task) !== trials ||
          trials !== source.attempts_per_task || run.length !== trials * 20) throw new Error('TCSExam-Lite invalid attempt count');
      const metrics: Record<string, number> = { attempts: run.length, taskCount: 20, provisional, developmentHours: data.development_hours };
      let total = 0;
      for (const [i, track] of tracks.entries()) {
        let sum = 0;
        for (const [key] of tasks.slice(i * 5, i * 5 + 5)) {
          let scores = 0;
          for (let j = 1; j <= trials; j++) {
            const pair = run.filter(a => a.task === key && a.attempt === j && a.track === track);
            if (pair.length !== 1) throw new Error('TCSExam-Lite missing or repeated attempt');
            const value = pair[0].score;
            if ((i === 0 || i === 3) && ![0, 1].includes(value)) throw new Error('TCSExam-Lite invalid proof result');
            scores += value;
            metrics[key + 'Attempt' + j] = value * 100;
          }
          metrics[key] = scores * 100 / trials;
          sum += metrics[key];
        }
        const value = numeric(r[track + '_percent']);
        const points = numeric(r[track + '_points']);
        close(sum / 5, value);
        close(value * (i === 3 ? 0.1 : 0.3), points);
        close(value, old[i], 0.050001);
        metrics[keys[i]] = value;
        metrics[keys[i] + 'Points'] = points;
        total += points;
      }
      const score = numeric(r.index);
      close(total, score);
      close(score, old[4], 0.050001);
      rows.push({ model, harness, setting, trials, metrics, score });
    }
    const [version, setting, trials, old] = paper[archived];
    const metrics: Record<string, number> = { attempts: 20 * trials, taskCount: 20 };
    for (const [i, key] of keys.entries()) metrics[key] = old[i];
    for (const [i, [key]] of tasks.entries()) metrics[key] = archivedScores[i];
    rows.push({ model: archived, harness: version.replace(/ \d+(?:\.\d+)+$/, ''), setting, trials, metrics, score: old[4] });
    return rows;
  },
};
export default board;
