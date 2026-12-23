// Tencent publishes a presentation benchmark separate from the 50 WorkBuddy Office tasks.
// Keep its reported Overall. The rounded dimensions cannot reproduce it reliably.
import type { Leaderboard } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';

const benchmark = 'deskeval-slides';
const page = 'https://workbuddybench.com/en-US/deskeval-slides.html';
const script = '/deskeval-slides/assets/site-app.js?v=wb-20261219b';
const feed = new URL(script, page).href;
const harnesses = new Map([['Codex', 'codex'], ['Claude Code', 'claude-code'], ['OpenCode', 'opencode']]);
const formula = 'Overall = 0.35 × L1 + 0.30 × L2 + 0.35 × L3 (out of 100)';

// Only accept the flat literal fields used in MODELS. Never evaluate the page script.
function configuration(source: string) {
  const fields = source.trim().replace(/,$/, '').split(/\s*,\s*/);
  const names = ['m', 'h', 'e', 'l0', 'valid', 'l1', 'l2', 'l3', 'cost', 'all'];
  if (fields.length !== names.length) throw new Error('Review DeskEval-Slides fields');
  const values = fields.map((field, i) => {
    const pair = /^([a-z0-9]+):\s*(.+)$/.exec(field);
    if (!pair || pair[1] !== names[i]) throw new Error('Expected DeskEval-Slides field ' + names[i]);
    if (i < 3) {
      const value = /^'([A-Za-z0-9][A-Za-z0-9./ -]*)'$/.exec(pair[2])?.[1];
      if (!value || value.trim() !== value) throw new Error('Invalid DeskEval-Slides configuration');
      return value;
    }
    if (!/^(?:0|[1-9]\d{0,4})(?:\.\d{1,2})?$/.test(pair[2])) throw new Error('Invalid DeskEval-Slides number');
    return pair[2];
  });
  const [model, harness, effort] = values;
  const harnessId = harnesses.get(harness);
  const [l0, valid, l1, l2, l3, cost, score] = values.slice(3).map(Number);
  if (!harnessId || !['High', 'Medium', 'Max', 'N/A'].includes(effort) ||
      !Number.isInteger(valid) || valid > 192 || l0 !== Number((100 * valid / 192).toFixed(2)) ||
      [l1, l2, l3, score].some(v => v > 100) || cost <= 0)
    throw new Error('Review DeskEval-Slides harness, effort, scores or task coverage');
  return {
    row: { model, harness, setting: 'effort ' + effort, score, cost, preserveSourceNumbers: true, preserveCostPrecision: true } as const,
    harnessId, values: [l0, valid, l1, l2, l3],
  };
}

export function slidesCount(html: string): number {
  const counts = [...html.matchAll(/<p>(\d+) agent configurations [^<>]+ evaluated on all 192 real office tasks\./g)];
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]*site-app\.js[^"]*)"/g)];
  if (counts.length !== 1 || !html.includes(formula) || scripts.length !== 1 || scripts[0][1] !== script)
    throw new Error('Review DeskEval-Slides scope or a new asset version');
  return Number(counts[0][1]);
}

export function slidesRows(js: string, count: number) {
  const arrays = [...js.matchAll(/\bconst\s+MODELS\s*=\s*\[([^\]]*)\]\s*;/g)];
  if (arrays.length !== 1 || !js.includes(formula) || !js.includes('L0 Render validity (%)') ||
      !js.includes('Mean cost ($ / task, lower is better') || !js.includes('r.valid}/192'))
    throw new Error('Review DeskEval-Slides units or MODELS');
  const literal = arrays[0][1].trim();
  if (!/^(?:\{[^{}]+\}\s*,\s*)+$/.test(literal)) throw new Error('Malformed DeskEval-Slides row list');
  const items = [...literal.matchAll(/\{([^{}]+)\}/g)].map(match => configuration(match[1]));
  const keys = items.map(({ row }) => JSON.stringify([row.model, row.harness, row.setting]));
  if (items.length < 12 || items.length !== count || new Set(keys).size !== items.length)
    throw new Error('Missing or duplicate DeskEval-Slides configuration');
  return items;
}

async function read() {
  const count = slidesCount(await fetchText(page, { redirect: 'error' }));
  await new Promise(resolve => setTimeout(resolve, 1050));
  return slidesRows(await fetchText(feed, { redirect: 'error' }), count);
}

const board = {
  benchmark, url: page + '#leaderboard', feed,
  terms: 'Tencent allows public reads in robots.txt. Its Slides license covers code and data. The page lists no separate results license. https://github.com/Tencent/workbuddy-bench/blob/deskeval/slides/LICENSE',
  headline: 'Tencent reports mean Overall points across 192 presentations. A deck that fails to render scores zero.',
  async fetch() { return (await read()).map(item => item.row); },
  async fetchWithTables(resolve, retrieved) {
    const items = await read();
    const table: MeasureTable = {
      key: 'presentations', title: 'Presentation quality by dimension', source: feed, retrieved,
      locator: 'DeskEval-Slides MODELS array, L0, valid deck counts and L1 through L3.',
      condition: 'Each configuration attempts all 192 tasks. The overall score weights structure at 35%, content at 30% and visual quality at 35%. Invalid decks score zero.',
      note: 'The ranking reports Overall and mean cost per task. This table lists render validity and the three quality dimensions.',
      columns: [
        { name: 'L0', definition: 'Share of presentations that render successfully.', unit: '%', better: 'higher', kind: 'score' },
        { name: 'Valid', definition: 'Number of decks that pass the render check.', unit: 'decks', better: null, kind: 'stat' },
        { name: 'L1', definition: 'Structural quality, including overflow and overlapping elements.', unit: 'points', better: 'higher', kind: 'score' },
        { name: 'L2', definition: 'Content reliability against instructions and sources.', unit: 'points', better: 'higher', kind: 'score' },
        { name: 'L3', definition: 'Visual quality, including design and whitespace.', unit: 'points', better: 'higher', kind: 'score' },
      ],
      rows: items.map(({ row, harnessId, values }) => {
        const model = resolve(row.model);
        return { label: row.model, ...(model ? { model } : {}), harnessId, setting: row.harness + ', ' + row.setting, values };
      }),
    };
    return { rows: items.map(item => item.row), tables: { [benchmark]: [table] } };
  },
} satisfies Leaderboard;
export default board;
