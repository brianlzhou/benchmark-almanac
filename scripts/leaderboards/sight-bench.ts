import { createHash } from 'node:crypto';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

const feed = 'https://raw.githubusercontent.com/ICCOLab/SIGHT-Bench/main/README.md';
const paper = 'https://arxiv.org/html/2612.24114v1';
const dimensions = {
  GC: 'Geometric comparison', SC: 'Scene configuration', VA: 'Viewpoint analysis',
  WF: 'World-frame motion', TN: 'Topological navigation',
};
const tasks = {
  CRD: 'Camera-relative distance', PE: 'Physical elevation', IOD: 'Inter-object distance',
  RP: 'Relative position', MOL: 'Multi-object layout', CR: 'Camera rotation', CVSM: 'Cross-view scene matching',
  WFM: 'World-frame motion', VS: 'View selection', SCons: 'Spatial consistency',
  DC: 'Direct connectivity', RPlan: 'Route planning',
};
const parts: Record<string, BoardPart> = {};
for (const [id, name] of Object.entries(dimensions)) parts[id] = { name, group: 'Dimension' };
// The motion dimension contains just one task. Verify it without showing it twice.
for (const [id, name] of Object.entries(tasks)) if (id !== 'WFM') parts[id] = { name, group: 'Subtask' };
const header = ['Model / configuration', ...Object.keys(dimensions), 'Overall'];
const groups = new Set([
  'Human and controls', 'Proprietary MLLMs', 'Large Open-Weight Models', 'Medium Open-Weight Models',
  'Small Open-Weight Models', 'Spatially enhanced models',
]);
const controls = new Set(['Human', 'Random', 'Text-only (Qwen3-VL-8B)']);
const unspecified = new Set(['DeepSeek-V4.1-Flash', 'Qwen3.8-Max']);
const high = 'DeepSeek-V4.1-Flash (high-effort)';
const effects = new Map([
  ['Claude Opus 5.5 (thinking)', 'Claude Opus 5.5'], ['GPT-6.1-Sol (thinking)', 'GPT-6.1-Sol'],
]);
function percentage(s: string) {
  if (!/^\d+\.\d$/.test(s) || Number(s) > 100) throw new Error('Invalid SIGHT-Bench accuracy');
  return Number(s);
}
function records(rows: string[][], fields: string[]) {
  if (rows[0].join('|') !== fields.join('|')) throw new Error('Changed SIGHT-Bench columns');
  const out = new Map<string, string[]>();
  for (const [name, ...cells] of rows.slice(1)) {
    if (!name || out.has(name) || cells.length !== fields.length - 1) throw new Error('Check SIGHT-Bench labels');
    if (groups.has(name) && cells.every(s => !s)) continue;
    out.set(name, cells);
  }
  return out;
}
function details(cells: string[]) {
  const values = cells.map(percentage);
  if (values.length !== 6) throw new Error('Missing SIGHT-Bench dimension');
  return { score: values[5], metrics: Object.fromEntries(Object.keys(dimensions).map((k, i) => [k, values[i]])) };
}
function modelName(name: string) {
  return unspecified.has(name) ? name + ' (snapshot unspecified)' : name;
}
function addTasks(metrics: Record<string, number>, values: string[]) {
  if (values.length !== 12) throw new Error('Incomplete SIGHT-Bench subtask scores');
  Object.keys(tasks).forEach((k, i) => {
    const value = percentage(values[i]);
    if (k !== 'WFM') metrics[k] = value;
    else if (value !== metrics.WF) throw new Error('Different world-frame motion results');
  });
}

export function sightResults(markdown: string, html: string): LeaderboardRow[] {
  const main = markdownTables(markdown).filter(t => t[0].join('|') === header.join('|'));
  // The authors renamed the section to Results. Match the reviewed section, including
  // its link to the main table. Keep the checks against all nine paper tables below.
  const results = markdown.split(/^## /m).slice(1).filter(section => section.startsWith('Results\n'));
  const reviewed = results.length === 1 && createHash('sha256').update('## ' + results[0].trimEnd()).digest('hex') ===
    '06a5ebb55c5360c89a0fc653df50fd2dd92cd8ce10e500455b41775d88b49e1e';
  if (main.length !== 1 || (results.length ? !reviewed : !markdown.includes('SIGHT-Bench Leaderboard'))) {
    throw new Error('Missing SIGHT-Bench leaderboard');
  }
  const live = records(main[0], header);
  const grids = publishedTables(html);
  function grid(anchor: string, digest: string) {
    const found = grids.filter(t => t.anchor === anchor);
    if (found.length !== 1 || found[0].figureDigest !== digest) throw new Error('Check SIGHT-Bench ' + anchor);
    return found[0].rows;
  }
  const original = records(grid('S4.T2', '0054b30fb876e3ca9762'), header);
  const extra = records(grid('A1.T6', 'e0f0bf66cd58ee54f58c'), header);
  const taskNames = Object.keys(tasks);
  const left = records(grid('A1.T7', 'f121fac324c29c391303'), [header[0], ...taskNames.slice(0, 5)]);
  const right = records(grid('A1.T8', '01db14d97dbe13bd4e61'), [header[0], ...taskNames.slice(5)]);
  const intervals = new Map([
    ...grid('A1.T13', 'f4b4b5065f4187f740c3').slice(1),
    ...grid('A1.T14', 'dd8fec19a5764f40d363').slice(1),
  ].map(([name, score, ci]) => [name, { score, ci }]));
  // Never attach a paper's interval, subtasks or configuration to a changed
  // score. Labels include inference settings, including both GPT-5.5 runs.
  for (const [label, values] of original) {
    if (live.get(label)?.join('|') !== values.join('|')) throw new Error('Changed SIGHT-Bench row ' + label);
  }
  const rows: LeaderboardRow[] = [];
  for (const [label, cells] of [...live, ...extra]) {
    if (controls.has(label)) continue;
    if (!original.has(label) && live.has(label)) throw new Error('Review new SIGHT-Bench configuration ' + label);
    const match = label.match(/ \((thinking|no reasoning|high-effort)\)$/);
    const name = match ? label.slice(0, -match[0].length) : label;
    const { score, metrics } = details(cells);
    const row: LeaderboardRow = {
      model: modelName(name), setting: match?.[1], score, metrics, harness: 'VLMEvalKit',
      ...(extra.has(label) ? { source: 'appendix' } : {}),
    };
    // Tables 7, 8, 13 and 14 omit the high-effort DeepSeek run.
    if (label !== high) {
      const k = effects.get(label) ?? label;
      const entry = intervals.get(k);
      const ci = entry?.ci.match(/^\[(\d+\.\d), (\d+\.\d)\]$/);
      if (!ci || entry?.score !== cells[5]) throw new Error('Missing SIGHT-Bench interval for ' + label);
      row.low = percentage(ci[1]);
      row.high = percentage(ci[2]);
      if (row.low > score || row.high < score) throw new Error('Invalid SIGHT-Bench interval');
      addTasks(metrics, [...(left.get(k) ?? []), ...(right.get(k) ?? [])]);
    }
    rows.push(row);
  }

  // Table 3 centers each backbone label on the second row of its group.
  // The NoTool runs repeat Table 2. Only the eight agent results are new.
  const agents = grid('S4.T3', '0b1340cbac5ff82c7408');
  const subtasks = grid('A1.T11', 'c40754d67d6778216646');
  for (const j of [0, 1]) {
    const [direct, py, claw] = agents.slice(1 + 3 * j, 4 + 3 * j);
    const model = py[0];
    if (direct[1] !== 'NoTool' || py[1] !== 'pySpatial' || claw[1] !== 'SpatialClaw' ||
        original.get(model)?.join('|') !== direct.slice(2).join('|') || subtasks[0][2 + 3 * j] !== model) {
      throw new Error('Check SIGHT-Bench agent references');
    }
    rows.push({ model, harness: py[1], source: 'agents', setting: 'Full perception', ...details(py.slice(2)) });
    const run = details(claw.slice(2));
    const directTasks = [...left.get(model)!, ...right.get(model)!];
    for (const [i, r] of subtasks.slice(2).entries()) {
      if (r[2 + 3 * j] !== directTasks[i]) throw new Error('Check SIGHT-Bench direct controls');
    }
    addTasks(run.metrics, subtasks.slice(2).map(r => r[3 + 3 * j]));
    rows.push({ model, harness: claw[1], source: 'agents', setting: '30 steps, no external perception or thinking', ...run });
  }
  for (const [model, ...cells] of grid('A1.T12', 'b1a32539a74bac3cd809').slice(1)) {
    rows.push({ model: modelName(model), harness: 'pySpatial', source: 'otherAgents', setting: 'Full perception', ...details(cells) });
  }
  if (rows.length !== 47) throw new Error('Incomplete SIGHT-Bench results');
  return rows;
}

const source = { feed: paper, terms: PAPER_TERMS, published: '2026-12-15' };
const board: Leaderboard = {
  benchmark: 'sight-bench', url: 'https://github.com/ICCOLab/SIGHT-Bench#results', feed,
  terms: 'The authors publish their main results on GitHub and the remaining results and intervals on arXiv.',
  headline: 'Accuracy on 1,000 questions. The paper gives 95% Wilson intervals for 38 direct runs. The Qwen3.8-Flash-Next interval relies on summary counts.',
  sources: {
    appendix: { ...source, name: 'SIGHT-Bench Table 6', url: paper + '#A1.T6' },
    agents: { ...source, name: 'SIGHT-Bench Table 3', url: paper + '#S4.T3' },
    otherAgents: { ...source, name: 'SIGHT-Bench Table 12', url: paper + '#A1.T12' },
  },
  parts, reference: ['VLMEvalKit'], harnesses: 'system',
  fetch: async () => sightResults(await fetchText(feed), await paperHtml(paper)),
};
export default board;
