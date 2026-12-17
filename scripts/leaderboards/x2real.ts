// The project ranks tabletop success. The November report compares different policies
// on a point scale. Keep both report tables out of the live ranking.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { nextFlight, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const report = 'https://x2robot.com/blogs/wall-oss-1-en/';
const assets = report + 'assets/benchmarks/';
const tabletop = assets + 'model-evaluation-interactive.html';
const mobile = assets + 'mobile-manipulation-evaluation.html';
const tasks = ['Move Fruit to Basket', 'Move Bottle on Shelf', 'Move Bottle to Bin'];
const policies = ['WALL-OSS-1.0', 'π0.5'];
const tuned = 'One epoch of fine-tuning on simulation data';

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('X2Real changed ' + field);
}

const project = 'https://x2robot.com/en/pages/x2real';
// Keep the original identities as a floor. New policies must appear in the published count.
const originalEntrants = new Map([
  ['SageVLA-A2', 'Shanghai AI Lab'], ['wall-oss-preview', 'X Square Robot'],
  ['PI0.5', 'Physical Intelligence'], ['DreamZero', 'Nvidia'], ['Wall-OSS-0.5', 'X Square Robot'],
]);
const header = ['Rank', 'Model', 'Organization', 'ID Score', 'ID SR', 'OOD Score', 'OOD SR'];

function measure(value: string, rate: boolean, change: boolean) {
  const match = value.match(/^(\d+(?:\.\d+)?)(%?)(?: \(([+-]?\d+(?:\.\d+)?)(pp|%)?\))?$/);
  check(match && !!match[2] === rate && !!match[3] === change && !!match[4] === (change && rate) &&
    Number(match[1]) <= 100, 'project units or value');
  return { value: Number(match[1]), delta: Number(match[3]) };
}

export function readX2RealProject(html: string): LeaderboardRow[] {
  const page = nextFlight(html);
  const sections = [...page.matchAll(/<section id="leaderboard"[^>]*>([\s\S]*?)<\/section>/g)];
  check(page.includes('<title>X2Real Benchmark</title>') && page.includes('href="https://arxiv.org/abs/2609.27449"') &&
    sections.length === 1, 'project identity');
  const section = sections[0][1];
  const count = text(section).match(/Benchmark Leaderboard Tabletop · ([1-9]\d*) models By OOD SR By OOD Score/);
  check(count && Number(count[1]) >= originalEntrants.size &&
    section.includes('data-sort="sr" aria-pressed="true"') && section.includes('data-sort="score" aria-pressed="false"'),
    'tabletop split or default ranking');
  const parsed = tables(section);
  const attributes = [...section.matchAll(/<tr\b([^>]*)>/g)].slice(1);
  check(parsed.length === 1 && parsed[0].length === Number(count[1]) + 1 && attributes.length === Number(count[1]) &&
    JSON.stringify(parsed[0][0].map(c => c.text)) === JSON.stringify(header), 'project columns or coverage');
  const seen = new Set<string>();
  const missing = new Set(originalEntrants.keys());
  let previous = 100;
  const rows = parsed[0].slice(1).map((row, i) => {
    check(row.length === header.length && row.every((c, j) => c.attrs['data-label'] === header[j]), 'project row scope');
    const [rank, name, org, idScore, idRate, oodScore, oodRate] = row.map(c => c.text);
    const key = name.toLowerCase();
    check(rank === String(i + 1).padStart(2, '0') && name && org && !seen.has(key) &&
      (!originalEntrants.has(name) || originalEntrants.get(name) === org), 'project roster');
    seen.add(key);
    missing.delete(name);
    const base = measure(idScore, false, false).value;
    const rate = measure(idRate, true, false).value;
    const score = measure(oodScore, false, true);
    const success = measure(oodRate, true, true);
    // Sorting uses the unrounded attributes. The displayed deltas refer to the visible cells.
    const raw = attributes[i][1].match(/^\s+data-score="(\d+(?:\.\d+)?)"\s+data-sr="(\d+(?:\.\d+)?)"\s*$/);
    check(raw, 'project sorting attributes');
    const points = Number(raw[1]);
    const percent = Number((100 * Number(raw[2])).toPrecision(15));
    check(points <= 100 && percent <= previous && Math.abs(points - score.value) <= 0.005001 &&
      Math.abs(percent - success.value) <= 0.050001, 'project sorting or displayed result');
    check(Math.abs(base + score.delta - score.value) < 1e-8 &&
      Math.abs(rate + success.delta - success.value) < 1e-8, 'project score changes');
    previous = percent;
    // The shared resolver strips "-preview" and would credit this result to an older WALL-OSS release.
    const model = name === 'wall-oss-preview' ? name + ' (' + org + ')' : name;
    return { model, agentOrg: org, score: percent, preserveScorePrecision: true as const,
      metrics: { idRate: rate, idScore: base, oodScore: points, scoreChange: score.delta, rateChange: success.delta } };
  });
  check(!missing.size, 'missing original policy');
  return rows;
}

// The next section contains RoboDojo. Its Open column measures open-ended tasks on that board.
function section(article: string) {
  const matches = [...article.matchAll(/<h3>Internal Simulation Evaluation<\/h3>([\s\S]*?)<h3>Public Simulation Leaderboard<\/h3>/g)];
  check(matches.length === 1 && article.includes('<h1>WALL-OSS-1.0: Understand More, Act Better</h1>') &&
    article.includes('<dd>November 23, 2026</dd>'), 'report edition');
  const body = matches[0][1];
  check(body.includes('href="https://arxiv.org/abs/2609.27449"') &&
    body.includes('src="./assets/benchmarks/simulation-evaluation.html"') &&
    body.includes('src="./assets/benchmarks/mobile-manipulation-evaluation.html"'), 'benchmark references');
  const prose = text(body.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/g, ''));
  check(prose.includes('all participating models except GPT-6-Astra are fine-tuned for one epoch on simulation data.') &&
    prose.includes('highest overall X2Real tabletop score among the evaluated models (67.55/100)') &&
    prose.includes('Across all three mobile manipulation tasks under out-of-distribution (OOD) conditions, WALL-OSS-1.0 outperforms π0.5.'),
  'training or evaluation conditions');
  const means = [...prose.matchAll(/Its mean OOD score reaches (\d+\.\d+), compared with (\d+\.\d+) for π0\.5/g)];
  check(means.length === 1, 'mobile means');
  return means[0].slice(1).map(Number);
}

function readTabletop(html: string): { name: string; total: number; reasoning: number; manipulation: number }[] {
  check(html.includes('<title>X2Real Tabletop Simulation Evaluation</title>') &&
    html.includes('id="note">Score = [Reasoning + Manipulation] (/50) + Pure Manipulation (/50)</p>'), 'tabletop scoring');
  const blocks = [...html.matchAll(/<script id="score-data" type="application\/json">([^<]+)<\/script>/g)];
  check(blocks.length === 1 && html.match(/\bid=["']score-data["']/g)?.length === 1, 'score data block');
  const rows = JSON.parse(blocks[0][1]);
  check(Array.isArray(rows) && rows.length === 7, 'tabletop coverage');
  // The fixed report publishes more precision than the downloadable image.
  // Pin IDs, labels and all 21 values together so a balanced score swap cannot pass.
  check(createHash('sha256').update(JSON.stringify(rows)).digest('hex') ===
    '04139f08bd707cb5fd350f10b79a5cd0c4ced9bfbb62856de2768401ebc3b0a2', 'tabletop roster or scores');
  return rows;
}

function readMobile(html: string, means: number[], retrieved: string, resolve: (name: string) => string | undefined): MeasureTable {
  check(html.includes('<title>X2Real Mobile Manipulation</title>') &&
    html.includes('OOD score · shared scale 0–60'), 'mobile scope');
  const figures = [...html.matchAll(/<figure class="task">([\s\S]*?)<\/figure>/g)];
  check(figures.length === tasks.length && html.match(/class="score"/g)?.length === 6, 'mobile coverage');
  const scores = figures.map(([, figure], i) => {
    check(figure.includes('<h2>' + tasks[i] + '</h2>'), 'mobile task');
    const runs = [...figure.matchAll(/<div class="score" data-model="([^"]+)"[^>]*><span>([^<]+)<\/span>[\s\S]*?<strong>([^<]+)<\/strong><\/div>/g)];
    check(runs.length === 2, 'mobile run count');
    return runs.map(([, id, name, value], j) => {
      check(id === ['wall', 'pi'][j] && name === policies[j] && /^\d+(?:\.\d+)?$/.test(value), 'mobile policy or score');
      return Number(value);
    });
  });
  check(JSON.stringify(scores) === '[[45,30.5],[42.5,19],[45,25]]', 'mobile task scores');
  return {
    key: 'mobile-ood', title: 'X2Real mobile manipulation',
    source: report + '#simulation-mobile-results', locator: 'Internal Simulation Evaluation, mobile manipulation figure and preceding paragraph',
    condition: 'Three mobile manipulation tasks under out-of-distribution conditions. The tabletop ranking excludes these scores.',
    retrieved,
    columns: ['Mean OOD score', ...tasks].map((name, i) => ({
      name, kind: 'score', unit: 'score', better: 'higher',
      definition: i ? 'Out-of-distribution score on ' + name + '.' : 'Published mean across all three mobile manipulation tasks.',
    })),
    rows: policies.map((label, j) => {
      const values = scores.map(row => row[j]);
      // Check the published means. Never substitute a calculated mean for an absent one.
      check(Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) === means[j], 'mobile mean');
      const model = resolve(label);
      return { label, ...(model ? { model } : {}), values: [means[j], ...values] };
    }),
  };
}

export function readX2RealReport(article: string, chart: string, mobileChart: string, retrieved: string,
  resolve: (name: string) => string | undefined = () => undefined): MeasureTable[] {
  const means = section(article);
  const rows = readTabletop(chart);
  const table = readMobile(mobileChart, means, retrieved, resolve);
  return [{
    key: 'wall-oss-tabletop', title: 'Tabletop scores in the WALL-OSS-1.0 report',
    source: report + '#simulation-evaluation-results', locator: 'Internal Simulation Evaluation, X2Real tabletop chart',
    condition: 'X Square Robot fine-tuned every policy except GPT-6-Astra for one epoch on simulation data.',
    note: 'The chart prints two decimals. The underlying data retain the full precision of both components and the total.',
    retrieved,
    columns: [
      ['Total', 'Published tabletop score out of 100.'],
      ['Reasoning + Manipulation', 'Points out of 50 on tasks that require reasoning and manipulation.'],
      ['Pure Manipulation', 'Points out of 50 on manipulation alone.'],
    ].map(([name, definition]) => ({ name, definition, kind: 'score', unit: 'score', better: 'higher' })),
    rows: rows.map(({ name, total, reasoning, manipulation }) => {
      const model = resolve(name);
      return { label: name, ...(model ? { model } : {}),
        setting: name === 'GPT-6-Astra' ? 'No simulation fine-tuning' : tuned, values: [total, reasoning, manipulation] };
    }),
  }, table];
}

const board: Leaderboard = {
  benchmark: 'x2real', url: project + '#leaderboard', feed: [project, tabletop, mobile, report].join(', '),
  terms: 'X Square Robot publishes the comparison on its project page and in its WALL-OSS-1.0 report. The reader uses only aggregate results.',
  headline: 'The project ranks tabletop policies by out-of-distribution success rate. The report gives separate tabletop and mobile scores.',
  exactMetrics: ['oodScore'],
  stats: {
    idRate: { name: 'In-distribution success rate', unit: '%', better: 'higher' },
    idScore: { name: 'In-distribution score', unit: 'score', better: 'higher' },
    oodScore: { name: 'Out-of-distribution score', unit: 'score', better: 'higher' },
    scoreChange: { name: 'Score change', unit: 'score', better: 'higher', note: 'Out-of-distribution score minus in-distribution score, as printed.' },
    rateChange: { name: 'Success rate change', unit: 'score', better: 'higher', note: 'Change from in-distribution to out-of-distribution success, in percentage points.' },
  },
  async fetch() { return readX2RealProject(await fetchText(project)); },
  async fetchWithTables(resolve, retrieved) {
    const rows = await board.fetch();
    const [article, chart, mobileChart] = await Promise.all([report, tabletop, mobile].map(url => fetchText(url)));
    return { rows, tables: { x2real: readX2RealReport(article, chart, mobileChart, retrieved, resolve) } };
  },
};
export default board;
