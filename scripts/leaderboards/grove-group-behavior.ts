import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.09874';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen3-4B-Instruct-2507': 'qwen3-4b-instruct-2507',
  'Qwen3.5-4B': 'qwen3-5-4b',
  'gpt-5-nano-2025-08-07': 'gpt-5-nano',
  'gpt-5-mini-2025-08-07': 'gpt-5-mini',
  'gpt-5-2025-08-07': 'gpt-5',
  'gemini-3-flash-preview': 'gemini-3-flash',
  'gemini-3.1-flash-lite': 'gemini-3-1-flash-lite',
  'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
};

function parsePair(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const parts = cell.split('/');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  return a !== undefined && b !== undefined ? [a, b] : undefined;
}

export default {
  benchmark: 'grove-group-behavior',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from GROVE (arXiv:2604.09874, Tables 1, 7, and 10), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    wikipedia: { name: 'Wikipedia Avg', group: 'Source', unit: 'score', better: 'higher' },
    techcrunch: { name: 'TechCrunch Avg', group: 'Source', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean of Wikipedia and TechCrunch average Vanilla consistency scores (0 to 100 scale) on GROVE from Tables 1, 7, and 10 of arXiv:2604.09874. Higher is better. Undated gpt-4o-mini remains unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t7 = tables.find(
      (t) =>
        /Table 7:\s*Consistency results across prediction models/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-4B-Instruct-2507/i.test(r[0] ?? '')),
    );
    const t10 = tables.find(
      (t) =>
        /Table 10:\s*Consistency results on GROVE benchmark/i.test(t.caption) &&
        t.rows.some((r) => /^Vanilla$/i.test(r[0] ?? '')),
    );
    // Table 1 (Qwen2.5-7B-Instruct) is in a <figure> whose class may not be ltx_table; scan all HTML tables
    const allTables = parseAllHtmlTables(html);
    const t1 = allTables.find(
      (t) =>
        t.rows.some((r) => r[0] === 'Vanilla' && r[1] === '67.7') &&
        t.rows.some((r) => /LoRA Finetuning/i.test(r[0] ?? '')),
    );
    if (!t7 || !t10 || !t1) {
      throw new Error('grove-group-behavior: Tables 1, 7, or 10 not found');
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Prediction Model$/i.test(raw)) continue;
      const vanilla = parsePair(r[1]);
      if (!vanilla) continue;
      const [wiki, tc] = vanilla;
      rows.push({
        model: ALIASES[raw] ? raw : guardSnapshot(raw),
        setting: 'Vanilla',
        score: round((wiki + tc) / 2, 2),
        metrics: {
          wikipedia: wiki,
          techcrunch: tc,
        },
      });
    }

    const t1Vanilla = t1.rows.find((r) => /^Vanilla$/i.test((r[0] ?? '').trim()));
    if (t1Vanilla) {
      const nums = t1Vanilla.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length >= 11) {
        const wiki = nums[9];
        const tc = nums[10];
        rows.push({
          model: 'Qwen2.5-7B-Instruct',
          setting: 'Vanilla',
          score: round((wiki + tc) / 2, 2),
          metrics: { wikipedia: wiki, techcrunch: tc },
        });
      }
    }

    const t10Vanilla = t10.rows.find((r) => /^Vanilla$/i.test((r[0] ?? '').trim()));
    if (t10Vanilla) {
      const nums = t10Vanilla.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length >= 11) {
        const wiki = nums[9];
        const tc = nums[10];
        rows.push({
          model: guardSnapshot('gpt-4o-mini'),
          setting: 'Vanilla',
          score: round((wiki + tc) / 2, 2),
          metrics: { wikipedia: wiki, techcrunch: tc },
        });
      }
    }

    if (rows.length !== 9) {
      throw new Error(`grove-group-behavior: expected 9 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
