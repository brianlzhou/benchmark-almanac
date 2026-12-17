import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAt, nextFlight, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

// Harbor publishes numeric values alongside formatted cells. Cross-check both before accepting a snapshot.
// The board holds the paper's 270 runs, so its rows are fixed; a new dataset revision must fail here and be reviewed.
const PAGE = 'https://hub.harborframework.com/orgs/archeval/datasets/archeval-bench';
const DATASET_SHA256 = '59d820608bc1e538b288f187b898526359c4bbbbf23d02adb85d4b5d63993f4d';
const DETAILS = 'Details Tasks 15 Version 3.0.1 Revision 4 Published Dec 16, 2026 Visibility Public';
const NOTE =
  'ArchEval evaluation results from 270 runs. Ranked by Beat-Improved, the share of runs beating the human-improved baseline on 12 tasks. Head-to-head measures win rate against the other agents on all 15 tasks. ± indicates the 95% interval in percentage points.';
const HEAD = '#|Model|Harness|Beat-Improved|Head-to-head|Submitted';
const BOARD_ID = 'f0675aae-f672-4ddc-ac1f-e04ed870aca3';
const PREFIX = '/orgs/archeval/datasets/archeval-bench/latest/leaderboards/paper/entries/';

// The Harbor board identifies the paper runs. Join only those exact entries to
// Table 5, https://arxiv.org/html/2612.21142v1#S5.T5. Each pair is a value and
// the half-width of its 95% interval. Input is in millions and output in thousands.
type Estimate = [number, number];
interface PaperRun {
  model: string; harness: string;
  correct: Estimate; published: Estimate; improved: Estimate; win: Estimate;
  hours: Estimate; input: Estimate; output: Estimate; usd: Estimate;
}
const PAPER_RUNS = new Map<string, PaperRun>([
  ['f2e9e043-0568-4878-b366-65709006cceb', {
    model: 'Gemini 4 Neon', harness: 'Antigravity', correct: [84, 7], published: [64, 9], improved: [47, 8], win: [69, 6],
    hours: [5.6, 0.9], input: [40.7, 4], output: [493, 42], usd: [27, 3],
  }],
  ['effe59d9-58ef-40b9-9cb9-35b76353cfb3', {
    model: 'Gemini 4 Carbon', harness: 'Antigravity', correct: [87, 4], published: [64, 5], improved: [39, 8], win: [58, 5],
    hours: [8, 1], input: [39.3, 3], output: [517, 42], usd: [43, 4],
  }],
  ['5679c9d0-4a86-42b3-9fc3-23ba5c90e6b7', {
    model: 'Opus 5.5', harness: 'Claude Code', correct: [93, 4], published: [67, 4], improved: [31, 6], win: [66, 4],
    hours: [6.1, 0.6], input: [86.2, 11], output: [354, 30], usd: [35, 4],
  }],
  ['f07e88a4-bd7e-44de-8012-14c1c5bd40e2', {
    model: 'GPT-6.1 Sol', harness: 'Codex', correct: [98, 3], published: [59, 5], improved: [28, 4], win: [56, 5],
    hours: [4.9, 0.7], input: [55.8, 4], output: [326, 33], usd: [13, 1],
  }],
  ['4c04f95e-602e-4ee6-9547-f5aa6624fd54', {
    model: 'Gemini 4 Argon', harness: 'Antigravity', correct: [78, 3], published: [49, 5], improved: [25, 7], win: [39, 5],
    hours: [6.8, 0.9], input: [44.7, 4], output: [589, 50], usd: [18, 1],
  }],
  ['696b7d9b-762b-4fc4-8b44-dbcee65621f1', {
    model: 'Gemini 3.8 Flash', harness: 'Antigravity', correct: [82, 4], published: [23, 6], improved: [3, 4], win: [12, 4],
    hours: [2.5, 0.5], input: [79.5, 12], output: [387, 90], usd: [9, 1],
  }],
]);

interface RecordRow {
  id: string;
  leaderboard_id: string;
  status: string;
  created_at: string;
  rank: number;
  metadata: Record<string, unknown>;
  metrics: Record<string, unknown>;
}
interface View {
  board: string;
  defaultBoard: string;
  boards: { name: string; title: string }[];
  rankBy: { accessor: string; direction: string }[];
  columns: { id: string; header: string; accessor: string; description?: string }[];
  rows: RecordRow[];
  canSeeHidden: boolean;
  isOwner: boolean;
}
function requireField(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('archeval-bench: ' + why);
}
/** A whole-percent value the board prints as "47% ± 8", with its half-width 95% interval. */
function percent(value: unknown, ci: unknown, label: unknown, cell: string, key: string) {
  requireField(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100, 'invalid ' + key);
  requireField(typeof ci === 'number' && Number.isInteger(ci) && ci >= 0 && ci <= 100, 'invalid ' + key + ' interval');
  requireField(label === `${value}% ± ${ci}` && cell === label, key + ' label mismatch');
  return { value, ci };
}

export function parseHarbor(page: string): LeaderboardRow[] {
  const visible = text(page);
  requireField(visible.includes(DETAILS) && page.includes('title="' + DATASET_SHA256 + '"'), 'dataset changed');
  requireField(visible.includes(NOTE), 'method changed');
  const flight = nextFlight(page);
  const marker = '{"org":"archeval","name":"archeval-bench","datasetRef":"latest","boards":';
  const start = flight.indexOf(marker);
  requireField(start >= 0 && flight.lastIndexOf(marker) === start, 'missing or ambiguous leaderboard');
  const view = jsonAt<View>(flight, start);
  requireField(view.board === 'paper' && view.defaultBoard === view.board, 'wrong view');
  requireField(view.canSeeHidden === false && view.isOwner === false, 'reading a privileged view');
  requireField(view.boards.length === 1 && view.boards[0].title === 'ArchEval v1 · Paper results', 'board set changed');
  requireField(
    view.rankBy.map(r => r.accessor + ':' + r.direction).join('|') === 'metrics.imp:desc|metrics.win:desc',
    'ranking changed',
  );
  requireField(
    view.columns.map(c => c.accessor).join('|') === 'metadata.model|metadata.harness|metrics.imp|metrics.win',
    'metric accessors changed',
  );
  const [imp, win] = view.columns.slice(2);
  requireField(
    imp.description === '12 tasks with a human-improved baseline · 95% interval' &&
      win.description === 'All 15 tasks · 95% interval',
    'measure scope changed',
  );
  const all = tables(page);
  const [header, ...body] = all[0] ?? [];
  requireField(all.length === 1 && (header?.map(c => c.text).join('|') ?? '') === HEAD, 'table headings changed');
  const count = visible.match(/\b(\d+) entries · Updated\b/);
  requireField(count && body.length === Number(count[1]) && body.length === view.rows.length, 'incomplete result set');
  requireField(body.length >= 6, 'too few entries to publish');
  const ids = new Set<string>();
  const settings = new Set<string>();
  const results = body.map((cells, index) => {
    const row = view.rows[index];
    const r = cells.map(cell => cell.text);
    requireField(r.length === header.length && r[0] === String(index + 1) && row.rank === index + 1, 'row order changed');
    requireField(row.status === 'display' && row.leaderboard_id === BOARD_ID, 'unexpected row source');
    requireField(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.id) && !ids.has(row.id), 'missing or repeated entry id');
    ids.add(row.id);
    const link = PREFIX + row.id;
    requireField(cells[1].html.includes('href="' + link + '"'), 'entry link mismatch');
    const [, model, harness] = r;
    const meta = row.metadata;
    requireField(model && model !== '—' && model === meta.model, 'model mismatch');
    requireField(harness && harness !== '—' && harness === meta.harness, 'harness mismatch');
    const key = JSON.stringify([model, harness]);
    requireField(!settings.has(key), 'repeated model and harness');
    settings.add(key);
    const date = row.created_at.match(/^\$D(\d{4}-\d{2}-\d{2})T/)?.[1];
    requireField(
      date && new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) === r[5],
      'submission date mismatch',
    );
    const m = row.metrics;
    const beat = percent(m.imp, m.imp_ci, m.imp_label, r[3], 'Beat-Improved');
    const head = percent(m.win, m.win_ci, m.win_label, r[4], 'Head-to-head');
    const paper = PAPER_RUNS.get(row.id);
    const metrics: Record<string, number> = { win: head.value, beatMargin: beat.ci, winMargin: head.ci };
    if (paper) {
      requireField(paper.model === model && paper.harness === harness &&
        paper.improved[0] === beat.value && paper.improved[1] === beat.ci &&
        paper.win[0] === head.value && paper.win[1] === head.ci, 'paper run identity changed');
      Object.assign(metrics, {
        correct: paper.correct[0], correctMargin: paper.correct[1],
        published: paper.published[0], publishedMargin: paper.published[1],
        hours: paper.hours[0], hoursMargin: paper.hours[1], costMargin: paper.usd[1],
        input: paper.input[0], inputMargin: paper.input[1],
        output: paper.output[0], outputMargin: paper.output[1],
      });
    }
    return {
      model,
      harness,
      score: beat.value,
      low: Math.max(0, beat.value - beat.ci),
      high: Math.min(100, beat.value + beat.ci),
      date,
      link: new URL(link, PAGE).href,
      metrics,
      ...(paper ? { cost: paper.usd[0], trials: 3 } : {}),
    };
  });
  requireField([...PAPER_RUNS.keys()].every(id => ids.has(id)), 'missing paper entry');
  return results;
}

const board: Leaderboard = {
  benchmark: 'archeval-bench',
  url: PAGE,
  feed: PAGE,
  terms: 'The ArchEval team publishes this public leaderboard on Harbor Hub. The page gives no separate reuse license for scores.',
  // Scores belong to the model and its coding agent together.
  harnesses: 'system',
  headline: 'The ranking uses the 12 tasks with an improved baseline. Table 5 reports mean cost per task attempt across 15 tasks. The authors used third-party list prices for Neon and Carbon.',
  chart: {
    title: 'Pairwise wins and cost per task attempt',
    x: { key: 'cost', label: 'Mean cost per task attempt', unit: '$', better: 'lower' },
    y: { key: 'win', label: 'Pairwise win rate', unit: '%', better: 'higher' },
    note: 'Figure 7 compares the six agents across all 15 tasks. The authors ran Neon and Carbon on a later version of Antigravity.',
  },
  stats: {
    correct: { name: 'Correct designs', unit: '%', better: 'higher', note: 'Share of correct runs across the 15 tasks in Table 5.' },
    correctMargin: { name: 'Correct 95% margin', unit: 'score', note: 'Half-width in percentage points.' },
    published: { name: 'Beat-Pub', unit: '%', better: 'higher', note: 'Share of runs beating the published baseline on the 13 tasks with one.' },
    publishedMargin: { name: 'Beat-Pub 95% margin', unit: 'score', note: 'Half-width in percentage points.' },
    hours: { name: 'Hours per run', unit: 'hours', better: 'lower' },
    hoursMargin: { name: 'Hours 95% margin', unit: 'hours' },
    costMargin: { name: 'Cost 95% margin', unit: 'usd' },
    input: { name: 'Input tokens per run', unit: 'millions', better: 'lower' },
    inputMargin: { name: 'Input tokens 95% margin', unit: 'millions' },
    output: { name: 'Output tokens per run', unit: 'thousands', better: 'lower' },
    outputMargin: { name: 'Output tokens 95% margin', unit: 'thousands' },
    beatMargin: { name: 'Beat-Improved 95% margin', unit: 'score', note: 'Published half-width in percentage points, before clipping to the 0–100% range.' },
    winMargin: { name: 'Head-to-head 95% margin', unit: 'score', note: 'Published half-width in percentage points.' },
    win: {
      name: 'Head-to-head win rate',
      unit: '%',
      better: 'higher',
      note: 'Share of matches won against the other agents over all 15 tasks, where the ranking measure covers only the 12 tasks with a human-improved baseline.',
    },
  },
  measures: { win: 'head-to-head' },
  async fetch() {
    return parseHarbor(await fetchText(PAGE));
  },
};
export default board;
