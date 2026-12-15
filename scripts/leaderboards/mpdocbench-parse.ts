// MPDocBench-Parse evaluates multipage document parsing VLMs on content fidelity, cross-page text/table merging, and heading hierarchy recovery.
// Reads Table 2 from the MPDocBench-Parse arXiv HTML paper, reporting Overall score (%) with eight fine-grained parsing metrics in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2605.22100';

const board: Leaderboard = {
  benchmark: 'mpdocbench-parse',
  url: 'https://arxiv.org/abs/2605.22100',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Overall multipage document parsing score (%) from Table 2, with Formula CDM, Table TEDS, Truncated Table TEDS, Figure F1, Heading TEDS, and edit distances in stats.',
  stats: {
    textEdit: { name: 'Text Edit Distance', unit: 'score', better: 'lower' },
    tTextEdit: { name: 'Truncated Text Edit Distance', unit: 'score', better: 'lower' },
    formulaCdm: { name: 'Formula CDM', unit: '%', better: 'higher' },
    tableTeds: { name: 'Table TEDS', unit: '%', better: 'higher' },
    tTableTeds: { name: 'Truncated Table TEDS', unit: '%', better: 'higher' },
    figureF1: { name: 'Figure F1', unit: '%', better: 'higher' },
    readOrderEdit: { name: 'Reading Order Edit Distance', unit: 'score', better: 'lower' },
    headingTeds: { name: 'Heading TEDS', unit: '%', better: 'higher' },
  },
  aliases: {
    'GLM-OCR': 'glm-ocr',
    'DeepSeek-OCR2': 'deepseek-ocr-2',
    'Gemini-3.1-pro-preview': 'gemini-3-1-pro',
    'ChatGPT-5.2-2025-12-11': 'gpt-5-2',
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b',
    'InternVL-3.5-38B': 'internvl3-5-38b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Overall/i.test(c)) && t[0]?.some((c) => /Heading TEDS/i.test(c)),
    );
    if (!table) throw new Error('MPDocBench-Parse Table 2 missing');
    const statCols: [string, number][] = [
      ['textEdit', 2],
      ['tTextEdit', 3],
      ['formulaCdm', 4],
      ['tableTeds', 5],
      ['tTableTeds', 6],
      ['figureF1', 7],
      ['readOrderEdit', 8],
      ['headingTeds', 9],
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (!r[0] || r[0] === r[1]) continue;
      const model = r[0]
        .replace(/\s+[A-Z][A-Za-z0-9\-.]+(?:\s+et\s+al\.|\s+[A-Z][A-Za-z]+)?\s*\(\d{4}[a-z]?\)\s*$/, '')
        .replace(/\s+\d+\s+\d+\s*\(\d{4}\)\s*$/, '')
        .trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, idx] of statCols) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 19);
  },
};

export default board;
