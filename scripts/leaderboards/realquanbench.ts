// The two tables describe the same configurations. R weights workflows, the mean weights configurations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText, today } from '../lib/util.ts';

const url = 'https://huggingface.co/datasets/RealQuanBench/RealQuanBench';
const feed = url + '/raw/main/README.md';
const domains = {
  modeling: 'Quantum Modeling', algorithms: 'Algorithm Synthesis', compilation: 'Native Compilation',
  correction: 'Quantum Error Correction', control: 'Instrument Control', inference: 'Hardware Inference',
  calibration: 'Processor Calibration',
};
const header = ['#', 'ID', 'Model', 'Harness', 'Score R (20 tasks)', 'Mean (22 configs)', 'Full Credit'];

// The leaderboard names the launcher in its own column, independently of the model.
const harnessIds = new Map([
  ['Codex', 'codex'], ['Antigravity CLI', 'antigravity'], ['Claude Code', 'claude-code'],
  ['DeepSeek Harness', 'deepseek-harness'], ['Qwen Code', 'qwen-code'],
  ['Grok Build', 'grok-build'], ['MiniMax Code', 'minimax-code'],
]);

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('RealQuanBench changed ' + why);
}

function score(cell: string) {
  check(/^(?:0\.\d{4}|1\.0000)$/.test(cell), 'score scale or precision');
  return Number(cell);
}

export function readRealQuan(card: string, retrieved: string, resolve: (name: string) => string | undefined = () => undefined) {
  const sections = [...card.replace(/\r\n/g, '\n').matchAll(/^## Leaderboard\n([\s\S]*?)(?=^## Benchmark Tasks\b)/gm)];
  check(sections.length === 1 && (card.match(/^## Leaderboard\s*$/gm) ?? []).length === 1, 'section');
  const section = sections[0][1];
  const count = section.match(/^\s*\*\*(\d+) model configurations\*\*, ranked by equal-weighted overall score \*\*R\*\* across the 20 core workflows \(scale `0–1`, higher is better; displayed to 4 decimal places using full-precision calculations\)\./);
  check(count && Number(count[1]) >= 14, 'scope');
  check(section.includes('**Mean (22 configs)** weights all three MQCal conditions individually.') &&
    section.includes('Overall score **R** averages equally over the 20 core workflows') &&
    section.includes('Domain Breakdown (7 Quantum Science Domains)') &&
    section.includes('Workflows within each domain are equally weighted; Processor Calibration averages B1 and K1 equally.'),
  'weighting or domains');
  const settings = section.split('\n').filter(line => /^- [A-Z]\d+ /.test(line));
  check(settings.length === 1 && settings[0] === '- T02 uses Hy4 in Claude Code with high reasoning effort.', 'effort');
  const size = Number(count[1]);
  const grids = section.split(/\n\s*\n/).filter(s => s.startsWith('|'));
  check(grids.length === 2, 'table count');
  function grid(block: string, names: string[]) {
    const lines = block.split('\n');
    check(lines.length === size + 2, 'table size');
    const rows = lines.map(line => {
      check(line.startsWith('|') && line.endsWith('|'), 'truncated row');
      const cells = line.slice(1, -1).split('|').map(s => s.trim());
      check(cells.length === names.length && cells.every(Boolean), 'table width');
      return cells;
    });
    check(rows[0].every((name, i) => name === names[i]) && rows[1].every(cell => /^:?-{3,}:?$/.test(cell)), 'columns');
    return rows.slice(2);
  }
  const overall = grid(grids[0], header);
  const breakdown = grid(grids[1], ['ID', 'Model', ...Object.values(domains)]);
  const byId = new Map(breakdown.map(r => [r[0], r]));
  check(byId.size === overall.length, 'domain IDs');
  const records: LeaderboardRow[] = [];
  const measures: MeasureTable[] = [
    {
      key: 'overall', title: 'Overall score and full credit', source: feed, retrieved,
      locator: 'Dataset card, Leaderboard, ' + count[1] + ' model configurations.',
      condition: 'R gives each of the 20 workflows equal weight. The separate mean weights the 22 configurations equally.',
      note: 'The settings identify the configuration, harness and any reported reasoning effort.',
      columns: [
        { name: 'R', definition: 'Overall score on a scale from zero to one.', unit: 'score', better: 'higher', kind: 'score' },
        { name: 'Configuration mean', definition: 'Published mean over 22 configurations.', unit: 'score', better: 'higher', kind: 'score' },
        { name: 'Full credit', definition: 'Workflows receiving full credit out of 20.', unit: 'count', better: 'higher', kind: 'score' },
        { name: 'Rank', definition: 'Position in the overall leaderboard.', unit: 'count', better: null, kind: 'stat' },
      ], rows: [],
    },
    {
      key: 'domains', title: 'Scores by domain', source: feed, retrieved,
      locator: 'Dataset card, domain table below the overall leaderboard.',
      condition: 'Each of the seven columns reports the score for one domain under the stated harness.',
      columns: Object.values(domains).map(name => ({
        name, definition: 'Published domain score for ' + name + '.', unit: 'score', better: 'higher', kind: 'score',
      })), rows: [],
    },
  ];
  for (const [i, [place, id, model, harness, printed, mean, full]] of overall.entries()) {
    const cells = byId.get(id);
    check(place === String(i + 1) && /^[A-Z]\d{2}$/.test(id) && cells?.[1] === model &&
      /^[\w .+-]+$/.test(model) && /^[\w .+-]+$/.test(harness), 'configuration or rank');
    byId.delete(id);
    const r = printed.match(/^\*\*(\d\.\d{4})\*\*$/);
    const credit = full.match(/^([0-9]|1[0-9]|20)\/20$/);
    check(r && credit, 'headline or denominator');
    const value = score(r[1]);
    check(!i || records[i - 1].score >= value, 'ranking order');
    const effort = id === 'T02';
    check(!effort || (model === 'Hy4' && harness === 'Claude Code'), 'T02 identity');
    const setting = id + (effort ? ' · High reasoning effort' : '');
    const values = cells.slice(2).map(score);
    const metrics = {
      configurationMean: score(mean), fullCredit: Number(credit[1]), rank: i + 1,
      ...Object.fromEntries(Object.keys(domains).map((name, j) => [name, values[j]])),
    };
    records.push({ model, harness, setting, score: value, metrics, preserveSourceNumbers: true });
    const harnessId = harnessIds.get(harness);
    check(harnessId, 'harness identity');
    const matched = resolve(model);
    const row = { label: model, setting: harness + ' · ' + setting, ...(matched ? { model: matched } : {}) };
    measures[0].rows.push({ ...row, values: [value, metrics.configurationMean, metrics.fullCredit, metrics.rank], harnessId });
    measures[1].rows.push({ ...row, values, harnessId });
  }
  check(!byId.size && records.some(r => r.setting?.startsWith('T02 ')), 'missing configuration');
  return { rows: records, tables: { realquanbench: measures } };
}

const read = () => fetchText(feed, { redirect: 'error' }, 1);
const board: Leaderboard = {
  benchmark: 'realquanbench', url, feed,
  terms: 'Hugging Face robots.txt allows the public card. Hub rate limits apply. The card marks its license as “other”. Only published leaderboard figures are read.',
  headline: 'The authors report R across 20 equally weighted workflows for each model and harness. The configuration mean uses different weights.',
  harnesses: 'system',
  parts: domains,
  stats: {
    configurationMean: { name: 'Mean over 22 configurations', unit: 'score', better: 'higher' },
    fullCredit: { name: 'Workflows with full credit out of 20', unit: 'count', better: 'higher' },
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
  },
  async fetch() { return readRealQuan(await read(), today()).rows; },
  async fetchWithTables(resolve, retrieved) { return readRealQuan(await read(), retrieved, resolve); },
};
export default board;
