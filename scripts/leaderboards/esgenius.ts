import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { cleanLtxCellKeepMarks, guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2506.01646v2';
const digest = '1716844b69c552e0698a2ee1843846af47a9497c796f411d445fb314c8f41556';

function accuracy(cell: string): number {
  if (!/^(?:0\.\d{4}|1\.0000)$/.test(cell)) throw new Error('Invalid ESGenius accuracy: ' + cell);
  return Number(cell.replace('.', '')) / 100;
}

// Figure 3 spells out the checkpoints abbreviated in Table 2. Several plain
// catalog names also match Instruct, so keep their base checkpoints distinct.
function checkpoint(name: string, size: string, tuned: boolean): string {
  const model = name + '-' + size;
  if (name === 'Gemma-3') return model + (tuned ? '-it' : '-pt');
  if (name === 'Qwen2.5-1M' && tuned) return 'Qwen2.5-' + size + '-Instruct-1M';
  if (name === 'Qwen2.5' || /^(?:Meta-)?Llama-3/.test(name)) {
    if (tuned) return model + '-Instruct';
    // The catalog links these three sizes directly to the base model cards.
    if (name === 'Qwen2.5' && ['0.5B', '1.5B', '3B'].includes(size)) return model;
    return model + ' (base)';
  }
  if (!tuned && ['DeepSeek-R1-Distill-Qwen', 'DeepSeek-R1-Distill-Llama', 'QwQ', 'Qwen3'].includes(name)) return model;
  throw new Error('Unknown ESGenius checkpoint: ' + model);
}

export function esgeniusRows(article: string): LeaderboardRow[] {
  const figures = article.match(/<figure id="A3\.T2"[^>]*>[\s\S]*?<\/figure>/g);
  if (figures?.length !== 1) throw new Error('Check ESGenius Table 2');
  const grids = tables(figures[0]);
  const [header, ...body] = grids[0] ?? [];
  if (grids.length !== 1 || body.length !== 50 ||
      header.map(c => c.text).join('|') !== 'Type|Family|Model|Size|S.G.|I-T|Rea|Zero-Shot|RAG|Improvement' ||
      body[0][0].text !== 'Open Source' || body[0][0].attrs.rowspan !== '43' ||
      body[43][0].text !== 'Proprietary API' || body[43][0].attrs.rowspan !== '7') {
    throw new Error('Check ESGenius columns and groups');
  }
  const seen = new Set<string>();
  return body.map((cells, index) => {
    // Only Type and Family span rows. Read the eight fixed columns from the right.
    const anchor = 'A3.T2.2.1.' + (index + 2);
    if (cells.length < 8 || cells.length > 10 || cells[0].attrs.id !== anchor + '.1') throw new Error('Check ' + anchor);
    const [name, size, , instruction, , zero, rag, change] = cells.slice(-8).map(c => cleanLtxCellKeepMarks(c.html));
    if (instruction !== 'Yes' && instruction !== 'No') throw new Error('Invalid instruction tuning at ' + anchor);
    const open = index < 43;
    const model = open ? checkpoint(name, size, instruction === 'Yes') : guardSnapshot(name);
    if (!model || seen.has(model)) throw new Error('Missing or duplicate model at ' + anchor);
    seen.add(model);
    const row: LeaderboardRow = { model, score: accuracy(zero), setting: 'Zero-shot', link: feed + '#' + anchor };
    // The dagger marks industry estimates. An API run does not establish closed weights.
    if (/^\d+(?:\.\d+)?B$/.test(size)) row.params = Number(size.slice(0, -1));
    if (open) {
      if (!row.params || !/^-?\d+\.\d{2}%$/.test(change)) throw new Error('Invalid RAG comparison at ' + anchor);
      row.open = true;
      // Preserve the published relative changes, including declines and gains above 100%.
      row.metrics = { rag: accuracy(rag), improvement: Number(change.slice(0, -1)) };
    } else if (rag !== '-' || change !== '-') throw new Error('Unexpected API comparison at ' + anchor);
    return row;
  });
}

export default {
  benchmark: 'esgenius', static: 'paper', url: feed + '#A3.T2', feed,
  terms: 'He et al. publish ESGenius Table 2 under CC BY 4.0 on arXiv. The reader respects the arXiv crawl delay.',
  headline: 'Table 2 reports exact-match accuracy on all 1,136 questions without supporting passages. Figure 3 ranks models by this zero-shot score.',
  aliases: { 'Qwen2.5-Max (qwen-max-2025-01-25)': 'qwen2-5-max' },
  stats: {
    rag: { name: 'Long-context RAG accuracy', unit: '%', better: 'higher', note: 'The authors give each model the supporting passage for each question.' },
    improvement: { name: 'Relative change with RAG', unit: '%', better: 'higher', note: 'Table 2 gives the percentage change from zero-shot accuracy. Negative values mark declines.' },
  },
  async fetch() {
    return esgeniusRows(await checkedArticle(feed, digest));
  },
} satisfies Leaderboard;
