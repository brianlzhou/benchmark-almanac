// The authors' May 2025 MIR-Bench update, arXiv 2502.09933v5, sections 3.2 and 4.1–4.2.
// The full 693-function evaluation is MIR-Extended. MIR-Core selects 300 of those functions.
// Always use the printed Extended Average. A shot count or a Core average is not the headline.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/KaiYan289/MIR-Bench/HEAD/README.md';
const paper = 'https://arxiv.org/html/2502.09933';
const shots = [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
const unnamed = new Set(['Claude-3.5-Sonnet', 'Gemini-2.0 Flash', 'Mistral-Large-2']);
const limits = ['coreLimit1024', 'coreLimit2048', 'extendedLimit1024', 'extendedLimit2048'];

const parts: Record<string, BoardPart> = {
  coreAverage: { name: 'Average', group: 'MIR-Core', unit: '%', better: 'higher' },
};
const stats: Record<string, BoardStat> = {};
for (const n of shots) {
  parts['core' + n] = { name: n + ' shots', group: 'MIR-Core', unit: '%', better: 'higher' };
  stats['extended' + n] = { name: 'MIR-Extended, ' + n + ' shots', unit: '%', better: 'higher' };
}
for (const subset of ['Core', 'Extended']) {
  for (const n of [1024, 2048]) {
    stats[subset.toLowerCase() + 'Limit' + n] = {
      name: 'MIR-' + subset + ' context errors, ' + n + ' shots',
      note: 'Share of API calls that exceeded the context limit in Table 12.',
      unit: '%',
      better: 'lower',
    };
  }
}

function pct(raw: string): number {
  const n = numberCell(raw);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('MIR-Bench: invalid percentage');
  return n;
}
function checkSource(body: string, sha: string, label: string) {
  if (createHash('sha256').update(body).digest('hex') !== sha) throw new Error('MIR-Bench: verify ' + label + ' again');
}

function accuracy(section: string, expected: number): Map<string, number[]> {
  // This README omits the outer pipes. Supply them only for lines of the selected table.
  const markdown = section
    .split('\n')
    .filter((line) => line.includes('|'))
    .map((line) => '|' + line + '|')
    .join('\n');
  const groups = markdownTables(markdown);
  const [header, ...body] = groups[0] ?? [];
  if (
    groups.length !== 1 ||
    body.length !== expected ||
    header.join('|') !== ['Models', ...shots.map((n) => n + '-Shot'), 'Average'].join('|')
  )
    throw new Error('MIR-Bench: unexpected accuracy table');
  const models = new Map<string, number[]>();
  for (const [label, ...raw] of body) {
    if (!label || models.has(label) || raw.length !== shots.length + 1) throw new Error('MIR-Bench: incomplete row');
    models.set(label, raw.map(pct));
  }
  return models;
}

function contextErrors(html: string): Map<string, number[]> {
  const table = html.match(/<figure class="ltx_table" id="A4.T12">[\s\S]+?<\/figure>/g);
  if (table?.length !== 1) throw new Error('MIR-Bench: missing API context error table');
  checkSource(table[0], '5ed755ef1a8e53b9189914873681ff59e1fba18f7db51b0a9e2b58f7bbb52524', 'Table 12');
  const rows = tables(table[0])[0].map((row) => row.map((c) => c.text));
  if (rows.length !== 23 || rows[0].join('|') !== '|MIR-Core|MIR-Core|MIR-Extended|MIR-Extended')
    throw new Error('MIR-Bench: unexpected API error columns');
  const byModel = new Map<string, number[]>();
  for (const [name, ...values] of rows.slice(2)) {
    if (values.length !== 4) throw new Error('MIR-Bench: incomplete error rates');
    // Table 12 has no Extended values for the six models tested only on Core.
    if (values[2] === 'N/A' && values[3] === 'N/A') continue;
    const model = name.replace(/^OpenAI-(o1-(?:mini|preview)-0912)$/, '$1');
    if (byModel.has(model)) throw new Error('MIR-Bench: duplicate error rates');
    byModel.set(model, values.map(pct));
  }
  if (byModel.size !== 15) throw new Error('MIR-Bench: changed model pool');
  return byModel;
}

const board: Leaderboard = {
  benchmark: 'mir-bench',
  url: 'https://github.com/KaiYan289/MIR-Bench',
  feed,
  terms:
    'The authors publish accuracy in their MIR-Bench repository and context error rates in Table 12 of arXiv 2502.09933.',
  headline:
    'MIR-Extended reports average exact match accuracy across ten shot counts, with 6,930 problems at each count. MIR-Core selects 300 of the 693 functions.',
  parts,
  stats,
  aliases: {
    'o1-mini-0912': 'o1-mini',
    'o1-preview-0912': 'o1-preview',
    'GPT-4o-0806': 'gpt-4o-aug-2024',
    // Both source tables, paper section 3.2 and Table 12 specify 0718. Section 4.1 gives 0708 in prose.
    'GPT-4o-mini-0718': 'gpt-4o-mini',
  },
  async fetch() {
    const readme = (await fetchText(feed)).replace(/\r\n/g, '\n');
    const section = readme.match(/^## [^\n]*Leaderboard\n[\s\S]*?(?=^## )/m)?.[0].trimEnd();
    if (!readme.includes('https://arxiv.org/abs/2502.09933') || !section?.includes('exact match accuracy (0 to 100)'))
      throw new Error('MIR-Bench: verify the benchmark and metric');
    checkSource(
      section,
      '327e8b79cda2c85b9e4722d6c1d859338e93ccdad7a7de42dab2d455cc4d9c2e',
      'the published leaderboard',
    );
    const [coreText, fullText] = section.split('### MIR-Core\n')[1].split('### MIR-Extended\n');
    const core = accuracy(coreText, 21);
    const extended = accuracy(fullText, 15);
    const rates = contextErrors(await paperHtml(paper));
    const rows = Array.from(extended, ([label, scores]): LeaderboardRow => {
      const subset = core.get(label);
      const errors = rates.get(label);
      if (!subset || !errors) throw new Error('MIR-Bench: mismatched model ' + label);
      const metrics: Record<string, number> = {};
      shots.forEach((n, i) => {
        metrics['extended' + n] = scores[i];
        metrics['core' + n] = subset[i];
      });
      metrics.coreAverage = subset[shots.length];
      limits.forEach((key, i) => {
        metrics[key] = errors[i];
      });
      return {
        model: unnamed.has(label) ? label + ' (snapshot unspecified)' : label,
        setting: 'MIR-Extended, 4 to 2,048 shots',
        score: scores[shots.length],
        metrics,
      };
    });
    return checkedRows(rows, 15, 'MIR-Bench');
  },
};

export default board;
