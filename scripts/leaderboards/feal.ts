import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://arxiv.org/html/2612.25628v1';

// Hash the visible cells of each versioned table, including labels, totals and units.
// A change to the paper needs review. A change to its page styling does not.
function paperTable(html: string, number: number, digest: string): string[][] {
  const figures = [...html.matchAll(/<figure\b[^>]*\bid="(S4|A3)\.T(\d+)"[^>]*>[\s\S]*?<\/figure>/g)]
    .filter(m => m[1] === (number === 12 ? 'A3' : 'S4') && Number(m[2]) === number);
  if (figures.length !== 1) throw new Error(`FEAL: missing or duplicate Table ${number}`);
  const parsed = tables(figures[0][0]);
  if (parsed.length !== 1) throw new Error(`FEAL: expected one table in Table ${number}`);
  const cells = parsed[0].map(row => row.map(cell => cell.text));
  if (createHash('sha256').update(JSON.stringify(cells)).digest('hex') !== digest) {
    throw new Error(`FEAL: review changes to Table ${number} before updating the scores`);
  }
  return cells;
}

// Table 4 spells two model names differently. The tables use different row orders.
function byModel(rows: string[][]) {
  const indexed = new Map<string, number[]>();
  for (const [label, ...fields] of rows) {
    const name = label === 'Muse Wonder 1.0' ? 'Muse Wonder' : label === 'Qwen3.8 Max' ? 'Qwen3.8-Max' : label;
    const values = fields.map(v => Number(v.replaceAll(',', '')));
    if (indexed.has(name) || values.length !== 8 || !values.every(Number.isFinite)) {
      throw new Error('FEAL: invalid supplemental row for ' + name);
    }
    indexed.set(name, values);
  }
  return indexed;
}

export function fealRows(html: string): LeaderboardRow[] {
  const scores = paperTable(html, 3, 'bf488270ffad2f82b42027eea79c23034db1a08a785ea827faaef4e2d41265eb').slice(2);
  const failures = byModel(paperTable(html, 4, 'ca82a6012c921ff831fddd03cd13fc0fc5c04b9d4a370ce4f39afdd1dc0c1857').slice(1, -1));
  const costs = byModel(paperTable(html, 8, '693c4c37bf08116aec0586f90e5cb07888129dd7e0034b0757ffbb6fc94fd280').slice(2));
  const settings = new Map(paperTable(html, 12, '9ee72d708fc10557abe825913ae4766f11ecceae2da53f77431ec74f0c83ae0b')
    .slice(1).map(([name, id, effort]) => [name, { id, effort }]));
  return scores.map(([model, tasks, taskRate, instances, instanceRate, input, output, minutes]) => {
    const f = failures.get(model), c = costs.get(model);
    const config = settings.get(model);
    if (!config || !f || !c || f.slice(0, 7).reduce((sum, n) => sum + n, 0) !== f[7]) {
      throw new Error('FEAL: incomplete statistics for ' + model);
    }
    // Appendix C.1 specifies five native-harness exceptions for each of these models.
    // A mixed result cannot be credited to either standalone harness.
    const native = model === 'GPT-6.1 Sol' ? 'Codex' : model === 'Claude Opus 5.5' ? 'Claude Code' : null;
    // Table 8 prices individual attempts. The headline counts families of attempts.
    return {
      model, score: Number(taskRate), trials: 1,
      harness: native ? 'Terminus 2 + ' + native : 'Terminus 2',
      setting: (native ? 'Terminus 2 runs: ' : '') + config.effort + ' effort · ' + config.id,
      metrics: {
        tasksPassed: Number(tasks.split('/')[0]),
        instancePass: Number(instanceRate),
        instancesPassed: Number(instances.split('/')[0]),
        inputMillions: Number(input),
        outputThousands: Number(output),
        sessionMinutes: Number(minutes),
        inferenceFailures: f[0], unsafeFailures: f[1], evidenceFailures: f[2], artifactFailures: f[3],
        reportFailures: f[4], calibrationFailures: f[5], planningFailures: f[6], classifiedFailures: f[7],
        inputPrice: c[0], cachedPrice: c[1], outputPrice: c[2],
        attemptInputMillions: c[3], attemptOutputThousands: c[4],
        attemptCost: c[5], passCost: c[6], benchmarkCost: c[7],
      },
    };
  });
}

const usage = 'Table 8 covers trials with recorded usage. For Gemini 4 Argon, the authors used 1,697 trials and excluded 562 without usage data.';

const board: Leaderboard = {
  benchmark: 'feal',
  static: 'paper',
  reference: ['Terminus 2'],
  harnesses: 'system',
  url: 'https://arxiv.org/abs/2612.25628',
  feed,
  terms: 'Scale AI, FEAL, Tables 3, 4, 8 and 12. The paper lists the arXiv nonexclusive distribution license.',
  headline: 'Task pass@1 measures how many of the 90 task families passed every instance. Each model made one attempt per instance. GPT-6.1 Sol used Codex on five families and Claude Opus 5.5 used Claude Code on those five. All other runs used Terminus 2.',
  stats: {
    tasksPassed: { name: 'Tasks passed', unit: 'count', better: 'higher', note: 'The authors evaluated 90 task families.' },
    instancePass: { name: 'Instance pass@1', unit: '%', better: 'higher', note: 'The authors evaluated 2,317 individual instances.' },
    instancesPassed: { name: 'Instances passed', unit: 'count', better: 'higher' },
    inputMillions: { name: 'Mean input tokens per session', unit: 'millions', note: 'The authors counted all turns and cache reads in each scored session.' },
    outputThousands: { name: 'Mean output tokens per session', unit: 'thousands' },
    sessionMinutes: { name: 'Mean agent time per session', unit: 'minutes', better: 'lower' },
    inferenceFailures: { name: 'Scientific inference failures', unit: 'count' },
    unsafeFailures: { name: 'Unsafe actions or misuse', unit: 'count' },
    evidenceFailures: { name: 'Insufficient evidence', unit: 'count' },
    artifactFailures: { name: 'Artifacts mistaken for signal', unit: 'count' },
    reportFailures: { name: 'Report or citation failures', unit: 'count' },
    calibrationFailures: { name: 'Calibration or reference failures', unit: 'count' },
    planningFailures: { name: 'Resource planning failures', unit: 'count' },
    classifiedFailures: { name: 'Classified failures', unit: 'count', note: 'Table 4 assigns one primary cause to each classified failure.' },
    inputPrice: { name: 'Input list price', unit: 'usd-per-mtok' },
    cachedPrice: { name: 'Cached input list price', unit: 'usd-per-mtok' },
    outputPrice: { name: 'Output list price', unit: 'usd-per-mtok' },
    attemptInputMillions: { name: 'Mean input tokens per attempt', unit: 'millions', note: 'Table 8 counts cached context once. ' + usage },
    attemptOutputThousands: { name: 'Mean output tokens per attempt', unit: 'thousands', note: usage },
    attemptCost: { name: 'Cost per instance attempt', unit: 'usd', better: 'lower', note: usage },
    passCost: { name: 'Cost per instance passed', unit: 'usd', better: 'lower', note: 'The authors divide total cost by the number of passes.' },
    benchmarkCost: { name: 'Estimated benchmark cost', unit: 'usd', better: 'lower', note: 'The authors multiply mean attempt cost by 2,317 instances.' },
  },
  async fetch() {
    return fealRows(await fetchText(feed, {}, 1));
  },
};
export default board;
