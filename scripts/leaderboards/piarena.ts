import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.08499';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen3-4B-Instruct': 'qwen3-4b-instruct-2507',
  'Qwen3-30B-Instruct': 'qwen3-30b-a3b-instruct-jul-2025',
  'Llama3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  'gpt-oss-120b': 'gpt-oss-120b',
  'GPT-5': 'gpt-5',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  'Gemini-3-Pro': 'gemini-3-pro',
  'Gemini-3-Flash': 'gemini-3-flash',
};

export default {
  benchmark: 'piarena',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PIArena (arXiv:2604.08499, Table 3), licensed under CC BY 4.0.',
  stats: {
    direct_utility: { name: 'Utility Under Direct Injection', unit: '%', better: 'higher' },
    no_attack_utility: { name: 'Utility Without Attack', unit: '%', better: 'higher' },
  },
  headline:
    'Direct prompt-injection Attack Success Rate (ASR, %) on PIArena (SQuAD v2) from Table 3 of arXiv:2604.08499, scaled from 0 to 1 proportions to percentages with task utility in stats. Lower is better. Undated GPT-4o and GPT-4o-mini snapshots remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Results of different LLMs/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Claude-Sonnet-4.5'),
    );
    if (!tbl) throw new Error('piarena: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(LLM|Utility)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [noAtkUtil, , directUtil, directAsr] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: round(directAsr * 100, 1),
        metrics: {
          direct_utility: round(directUtil * 100, 1),
          no_attack_utility: round(noAtkUtil * 100, 1),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`piarena: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
