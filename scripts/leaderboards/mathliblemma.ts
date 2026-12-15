import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.02561';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Full model names from Section 5.1 and Footnote 1 of arXiv:2602.02561.
const KNOWN: Record<string, string> = {
  'GPT-5.1': 'gpt-5-1',
  'Goedel-Prover-V2-32B': 'goedel-prover-v2-32b',
  'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
  'Qwen3-235B-A22B-Thinking-2507': 'qwen3-235b-a22b-thinking-jul-2025',
};

function mapRow(raw: string): { model: string; setting?: string } | null {
  if (/^Union\b/i.test(raw)) return null;
  if (raw === 'GPT') return { model: 'GPT-5.1', setting: 'none' };
  if (raw === 'GPT-Reasoning') return { model: 'GPT-5.1', setting: 'low reasoning' };
  if (raw === 'Kimina') return { model: 'Kimina-Prover-72B' };
  if (raw === 'Goedel') return { model: 'Goedel-Prover-V2-32B' };
  if (raw === 'DeepSeek-32B') return { model: 'DeepSeek-R1-Distill-Qwen-32B' };
  if (raw === 'DeepSeek-70B') return { model: 'DeepSeek-R1-Distill-Llama-70B' };
  if (raw === 'Qwen') return { model: 'Qwen3-235B-A22B-Thinking-2507' };
  return { model: raw };
}

export default {
  benchmark: 'mathliblemma',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MathlibLemma (arXiv:2602.02561, Table 3), licensed under CC BY 4.0.',
  parts: {
    foundational: { name: 'Foundational', group: 'Domain' },
    applied: { name: 'Applied', group: 'Domain' },
    abstract: { name: 'Abstract', group: 'Domain' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /^Goedel$/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('mathliblemma: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const mapped = mapRow(raw);
      if (!mapped) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [foundational, applied, abstractScore, total] = nums;
      rows.push({
        model: mapped.model,
        score: total,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        metrics: {
          foundational,
          applied,
          abstract: abstractScore,
        },
      });
    }
    if (rows.length !== 7) throw new Error(`mathliblemma: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
