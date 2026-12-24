// A single table switches between Standard and Agentic columns. Both tracks
// report Overall and the same three splits. A policy's icon is not its name.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text, type Cell } from '../lib/html.ts';

const PAGE = 'https://robocasa.ai/leaderboard';
const splits = ['Atomic-Seen', 'Composite-Seen', 'Composite-Unseen'];

// The linked submissions report these evaluation dates in their JSON and
// Markdown. The filenames contain different dates. Match the full filename.
const evaluated = new Map([
  ['TermiAgent-RSI_2026_12_06.md', '2026-12-15'],
  ['LoopWAM_2026_10_20.md', '2026-10-26'],
  ['MIRA_2026_10_28.md', '2026-10-26'],
  ['ly_gwm_robocasa_human300_2026_09_20.md', '2026-09-24'],
]);

// These counts are in the linked reports, outside the leaderboard. A revised
// submission needs another read before we attach the old protocol to it.
// HexaShell's notes describe a different model and different split scores.
const runs = new Map<string, { model: string; agent: string; effort: string; submitter: string;
  scores: number[]; episodesPerTask?: number; episodes?: number; successes?: number }>([
  ['Astra-6.2_2026_12_23.md', { model: 'Astra 6.2', agent: 'GPT-6.2-Astra', effort: 'high',
    submitter: 'RoboCasa Team', scores: [59, 60.3, 55.5, 61.1], episodesPerTask: 20 }],
  ['Opus-5.5_2026_12_23.md', { model: 'Opus 5.5', agent: 'Claude Opus 5.5', effort: 'high',
    submitter: 'RoboCasa Team', scores: [28, 33.9, 25.3, 24.1], episodesPerTask: 20 }],
  ['TermiAgent-RSI_2026_12_06.md', { model: 'TermiAgent-RSI', agent: 'GPT-6.3-Astra', effort: 'xhigh',
    submitter: 'TermiTech X-Lab', scores: [93.2, 94.3, 91.9, 93.3], episodesPerTask: 30, episodes: 1500 }],
  ['Cog-WM-LHMM_2026_11_04.md', { model: 'Cog-WM LHMM', agent: 'GPT-6-Astra', effort: 'medium',
    submitter: 'Cog-WM Team', scores: [65.2, 87.3, 65.4, 40], episodes: 2500, successes: 1629 }],
]);

function check(value: unknown, what: string): asserts value {
  if (!value) throw new Error('RoboCasa365: check ' + what);
}

function value(cell: Cell) {
  check(/^\d+(\.\d+)?%?$/.test(cell.text), 'numeric score');
  const score = Number(cell.text.replace(/%$/, ''));
  check(score <= 100, 'score range');
  return score;
}

function span(cell: Cell, name: string) {
  const found = [...cell.html.matchAll(/<span\b[^>]*class="([^"]+)"[^>]*>(.*?)<\/span>/gs)]
    .filter(m => m[1].split(/\s+/).includes(name));
  check(found.length === 1 && text(found[0][2]), name);
  return text(found[0][2]);
}

export function readRoboCasa(html: string): LeaderboardRow[] {
  const boards = tables(html).filter(t => t[0]?.some(c => c.text === 'Overall') && t[0].some(c => c.text === 'Model'));
  check(boards.length === 1 && boards[0].length > 1, 'leaderboard table');
  const [head, ...rows] = boards[0];
  const dual = head[2]?.text === 'Type Agent' && head[3]?.text === 'Submitter Type';
  const fields = dual ? ['Type Agent', 'Submitter Type'] : ['Type', 'Submitter'];
  check(head.map(c => c.text).join('|') === ['Rank', 'Model', ...fields, 'Overall', ...splits, 'Open Source'].join('|'), 'headers');
  if (dual) {
    for (const [i, standard, agentic] of [[2, 'Type', 'Agent'], [3, 'Submitter', 'Type']] as const) {
      const labels = [...head[i].html.matchAll(/<span data-show-for="([^"]+)"[^>]*>([^<]+)<\/span>/g)];
      check(labels.length === 2 && labels[0][1] === 'standard' && labels[0][2] === standard &&
        labels[1][1] === 'agentic' && labels[1][2] === agentic, 'track labels');
    }
  }
  const tracks = [...html.matchAll(/<tr\b[^>]*\bdata-type="([^"]+)"/g)].map(m => m[1]);
  if (dual) {
    check(tracks.length === rows.length, 'track markers');
    const filters = [...html.matchAll(/<button\b[^>]*data-value="(standard|agentic)"[^>]*>([\s\S]*?)<\/button>/g)];
    for (const track of ['standard', 'agentic']) {
      const filter = filters.filter(m => m[1] === track);
      const count = filter[0]?.[2].match(/class="rc-lb-filter__count">(\d+)<\/span>/);
      check(filter.length === 1 && count && Number(count[1]) === tracks.filter(t => t === track).length, track + ' count');
    }
  }
  const seen = new Set<string>();
  return rows.map((row, index) => {
    check(row.length === head.length, 'row width');
    const [, policy, first, second, overall] = row;
    const links = [...policy.html.matchAll(/<a\b[^>]*href="(https:\/\/github\.com\/robocasa-benchmark\/leaderboard\/blob\/main\/submissions_md\/[^"/]+\.md)"[^>]*>(.*?)<\/a>/gs)];
    check(links.length === 1, 'submission link');
    const [, link, label] = links[0];
    const model = text(label);
    const file = link.slice(link.lastIndexOf('/') + 1);
    const date = file.match(/(\d{4})([-_])(\d\d)\2(\d\d)\.md$/);
    check(model && date, 'policy and submission date');
    const day = [date[1], date[3], date[4]].join('-');
    check(Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day, 'submission date');
    const role = (cell: Cell, kind: string) => cell.attrs.class?.split(/\s+/).includes('rc-lb-' + kind + '-cell');
    const agentic = dual && tracks[index] === 'agentic';
    if (dual) check(agentic ? role(first, 'agent') && role(second, 'type') :
      tracks[index] === 'standard' && role(first, 'type') && role(second, 'submitter'), 'track columns');
    else check(!role(first, 'agent') && !role(second, 'type'), 'legacy columns');
    const type = (agentic ? second : first).text;
    const submitter = agentic ? span(policy, 'rc-lb-policy-meta') : second.text;
    const harness = agentic ? span(first, 'rc-lb-agent-name') : undefined;
    const effort = agentic ? span(first, 'rc-lb-policy-meta') : undefined;
    check(type && type !== 'undefined' && submitter && (!dual || /^Agent\b/.test(type) === !!agentic), 'type and submitter');
    const setting = 'type ' + type + (effort ? ', ' + effort : '');
    const key = JSON.stringify([model, setting, harness]);
    check(!seen.has(key), 'duplicate policy');
    seen.add(key);
    check(['', '✓'].includes(row[8].text), 'open-source status');
    const score = value(overall);
    const metrics = Object.fromEntries(splits.map((name, i) => [name, value(row[i + 5])]));
    const run = runs.get(file);
    if (run) {
      check(agentic && run.model === model && run.agent === harness && run.effort === effort &&
        run.submitter === submitter && run.scores[0] === score &&
        splits.every((k, i) => metrics[k] === run.scores[i + 1]), 'linked evaluation protocol for ' + model);
      if (run.episodesPerTask) metrics.episodesPerTask = run.episodesPerTask;
      if (run.episodes) metrics.episodes = run.episodes;
      if (run.successes != null) metrics.successes = run.successes;
    }
    return {
      model, setting, harness, submitter, link, date: evaluated.get(file) ?? day, score, metrics,
      open: row[8].text === '✓' ? true : undefined,
    };
  });
}

const board: Leaderboard = {
  benchmark: 'robocasa365',
  harnesses: 'system',
  stats: {
    episodesPerTask: { name: 'Episodes per task', unit: 'count', note: 'The submission states how often the agent attempted each task.' },
    successes: { name: 'Successful episodes', unit: 'count', note: 'The submission reports the exact number of successes.' },
    episodes: { name: 'Episodes in the evaluation', unit: 'count', note: 'The submission reports the total across all tasks.' },
  },
  parts: {
    'Atomic-Seen': { name: 'Atomic seen', group: 'Split' },
    'Composite-Seen': { name: 'Composite seen', group: 'Split' },
    'Composite-Unseen': { name: 'Composite unseen', group: 'Split' },
  },
  url: PAGE,
  feed: PAGE + ' (static HTML table, Overall)',
  terms: 'Static leaderboard page on GitHub Pages (no robots.txt rules); the submissions repository states no license and the site states no terms.',
  async fetch() { return readRoboCasa(await fetchText(PAGE)); },
};
export default board;
