import { parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.11593';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Gemini-3-Pro-Image': 'gemini-3-pro-image-preview-nano-banana-pro',
  'Gemini-2.5-Flash-Image': 'gemini-2-5-flash-image-preview-nano-banana',
  'GPT-Image-1.5': 'gpt-image-1-5',
  Seedream4_5: 'seedream-4-5',
  'Seedream4.5': 'seedream-4-5',
  BAGEL: 'bagel',
  'FLUX.2-dev': 'flux-2-dev',
  'Qwen-Image-Edit-2511': 'qwen-image-edit-2511',
  'Step1X-Edit-v1.2': 'step1x-edit-v1-2',
  'HY-image-3-instruct': 'hunyuanimage-3-0-instruct',
  'Qwen-Image-Edit-2509': 'qwen-image-edit-2509',
};


// Each operation has three consecutive criteria. The final group reports all operations together.
const operations = ['Add', 'Replace', 'Delete', 'Rearrange', 'Translate', 'Style', 'Combined', 'Reasoning'];
const criteria = { ia: 'Instruction adherence', tc: 'Text clarity', bp: 'Background preservation' };
const operationParts: Record<string, BoardPart> = {};
function keys(split: string) {
  const keys: string[] = [];
  for (const operation of operations) {
    for (const [code, criterion] of Object.entries(criteria)) {
      const key = [split.toLowerCase(), operation.toLowerCase(), code].join('_');
      operationParts[key] = { name: operation + ' / ' + criterion, group: split };
      keys.push(key);
    }
  }
  return keys;
}
const biKeys = keys('Bilingual');
const multiKeys = keys('Multilingual');

function results(figure: string, columns: string[]) {
  const [table] = parseLtxTables(figure);
  const [groups, labels, ...rows] = table.rows;
  if (groups.slice(1).filter(Boolean).join('|') !== [...operations, 'Overall'].join('|')
    || labels.slice(1).join('|') !== Array(9).fill('IA|TC|BP').join('|')
    || rows.length !== 18 || rows.at(-1)?.[0] !== 'vs. Baseline')
    throw new Error('Review the WeEdit layout');
  const out = new Map<string, { ia: number, tc: number, bp: number, parts: Record<string, number> }>();
  for (const [model, ...cells] of rows.slice(0, -1)) {
    if (!model || out.has(model) || cells.length !== columns.length + 3)
      throw new Error('Invalid WeEdit row');
    const numbers = cells.map(numberCell);
    const parts = Object.fromEntries(columns.map((key, i) => [key, numbers[i]]));
    const [ia, tc, bp] = numbers.slice(-3);
    out.set(model, { ia, tc, bp, parts });
  }
  return out;
}

export default {
  benchmark: 'weedit-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from WeEdit (arXiv:2603.11593, Tables 1 and 2), available under the arXiv perpetual non-exclusive license.',
  headline:
    'The Almanac averages six Overall scores for instruction adherence, text clarity and background preservation across both splits. Gemini-3-Pro judged both. Tables 1 and 2 include scores above the stated 0–9 scale.',
  parts: {
    bilingual: { name: 'Bilingual Overall', group: 'Split' },
    multilingual: { name: 'Multilingual Overall', group: 'Split' },
    bilingual_ia: { name: 'Bilingual Instruction Adherence', group: 'Criterion' },
    bilingual_tc: { name: 'Bilingual Text Clarity', group: 'Criterion' },
    bilingual_bp: { name: 'Bilingual Background Preservation', group: 'Criterion' },
    multilingual_ia: { name: 'Multilingual Instruction Adherence', group: 'Criterion' },
    multilingual_tc: { name: 'Multilingual Text Clarity', group: 'Criterion' },
    multilingual_bp: { name: 'Multilingual Background Preservation', group: 'Criterion' },
    ...operationParts,
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML_URL);
    const bi = results(verifiedFigure(html, 'S5.T1',
      '2366c9877a396f57421e1b7071d97d631a43b926abcdc1c5a90ea97bbe4f0022'), biKeys);
    const multi = results(verifiedFigure(html, 'S5.T2',
      'a67052ccbbd94c9beeb73514111c0bd00e9039ca9b7338097a2db30cfc98559d'), multiKeys);
    return Array.from(bi, ([model, b]) => {
      const m = multi.get(model);
      if (!m) throw new Error('Missing WeEdit multilingual result for ' + model);
      return {
        model,
        score: round((b.ia + b.tc + b.bp + m.ia + m.tc + m.bp) / 6, 2),
        metrics: {
          bilingual: round((b.ia + b.tc + b.bp) / 3, 2),
          multilingual: round((m.ia + m.tc + m.bp) / 3, 2),
          bilingual_ia: b.ia, bilingual_tc: b.tc, bilingual_bp: b.bp,
          multilingual_ia: m.ia, multilingual_tc: m.tc, multilingual_bp: m.bp,
          ...b.parts, ...m.parts,
        },
      };
    });
  },
} satisfies Leaderboard;
