import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/allenai/olmocr/HEAD/README.md';
// The October table added the release history. A later edit to the README changed no scores.
const revision = '2c90e6aaf2204b502051639e045a2c42f3977345';
const releaseFeed = `https://raw.githubusercontent.com/allenai/olmocr/${revision}/olmocr/bench/README.md`;
const parts = {
  ArXiv: { name: 'arXiv', group: 'Category' },
  'Old scans math': { name: 'Old scans math', group: 'Category' },
  Tables: { name: 'Tables', group: 'Category' },
  'Old scans': { name: 'Old scans', group: 'Category' },
  'Headers & footers': { name: 'Headers and footers', group: 'Category' },
  'Multi column': { name: 'Multi column', group: 'Category' },
  'Long tiny text': { name: 'Long tiny text', group: 'Category' },
  Base: { name: 'Base', group: 'Category' },
};
const categories = Object.keys(parts);
const rootLabels = [
  'Mistral OCR API', 'Marker 1.10.1', 'MinerU 2.5.4*', 'DeepSeek-OCR', 'Nanonets-OCR2-3B',
  'PaddleOCR-VL*', 'Infinity-Parser 7B*', 'Chandra OCR 0.1.0*', 'olmOCR v0.4.0',
];
const releaseLabels = [
  'olmOCR (first release)', 'v0.1.60 + Dynamic temp scaling', 'v0.1.68 + Better prompting',
  'v0.2.0 + New trainer, YAML, img resize, Qwen 2.5 VL', 'v0.3.0 + Handle blank pages',
  'v0.4.0 + Synth data, RLVR, souping',
];

function fail(detail: string): never {
  throw new Error('olmocr-bench: ' + detail);
}

function percent(value: string) {
  if (!/^\d{1,3}\.\d$/.test(value) || Number(value) > 100) fail('invalid percentage ' + value);
  return Number(value);
}

function readResults(html: string, labels: string[]) {
  const matches = tables(html).filter(([head]) => head?.some(c => c.text === 'Overall'));
  const header = ['', ...categories, 'Overall'];
  if (matches.length !== 1 || JSON.stringify(matches[0][0].map(c => c.text)) !== JSON.stringify(header)) {
    fail('expected one table with the eight OCR categories in order');
  }
  const rows = new Map<string, LeaderboardRow>();
  for (const cells of matches[0].slice(1)) {
    if (cells.length === 1 && !cells[0].text) continue; // Separator between OCR systems and releases.
    const label = cells[0]?.text;
    if (cells.length !== header.length || !labels.includes(label) || rows.has(label)) fail('unexpected row ' + label);
    const values = cells.slice(1, -1).map(c => percent(c.text));
    const result = cells[9].text.match(/^(\d{1,3}\.\d)\s*±\s*(\d{1,3}\.\d|\?)$/);
    if (!result || (result[2] === '?' && label !== 'Infinity-Parser 7B*')) fail('invalid interval for ' + label);
    const score = percent(result[1]);
    const width = result[2] === '?' ? undefined : percent(result[2]);
    // The source rounds each category and the overall score independently to tenths.
    if (Math.abs(values.reduce((sum, x) => sum + x, 0) / values.length - score) > 0.100001) {
      fail('overall score disagrees with the categories for ' + label);
    }
    rows.set(label, {
      model: label.replace(/\*$/, ''), score,
      low: width === undefined ? undefined : score - width, high: width === undefined ? undefined : score + width,
      metrics: Object.fromEntries(categories.map((key, i) => [key, values[i]])),
    });
  }
  if (rows.size !== labels.length) fail('missing results');
  return rows;
}

export function parseOlmOCR(primary: string, history: string): LeaderboardRow[] {
  const root = readResults(primary, rootLabels);
  const releases = readResults(history, [...rootLabels.slice(0, -1), ...releaseLabels]);
  if (!/marked with \*, which are reported by model authors/i.test(text(history))) fail('self-report note changed');
  // The detailed README repeats the current comparison and expands the release history.
  // Preserve the root identities and intervals, including the unknown width for Infinity-Parser.
  for (const [label, current] of root) {
    const other = releases.get(label === 'olmOCR v0.4.0' ? releaseLabels.at(-1)! : label)!;
    if (current.score !== other.score || current.low !== other.low || current.high !== other.high ||
        categories.some(key => current.metrics![key] !== other.metrics![key])) fail('conflicting sources for ' + label);
  }
  const rows = [...root.values()];
  for (const label of releaseLabels.slice(0, -1)) {
    const [version, setting] = label.split(' + ');
    rows.push({
      ...releases.get(label)!, model: setting ? 'olmOCR ' + version : version,
      ...(setting ? { setting } : {}), source: 'releases',
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'olmocr-bench', parts,
  url: 'https://github.com/allenai/olmocr',
  feed: FEED,
  terms: 'Public tables from the AllenAI olmOCR repository under Apache 2.0. Retain source attribution.',
  sources: {
    releases: {
      name: 'AllenAI olmOCR release history',
      url: `https://github.com/allenai/olmocr/blob/${revision}/olmocr/bench/README.md#results`,
      feed: releaseFeed, published: '2025-10-23',
      terms: 'The AllenAI benchmark README publishes these results under Apache 2.0.',
    },
  },
  async fetch() {
    return parseOlmOCR(await fetchText(FEED), await fetchText(releaseFeed));
  },
};
export default board;
