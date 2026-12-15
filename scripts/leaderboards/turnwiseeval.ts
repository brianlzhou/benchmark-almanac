import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.16759';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Olmo 3.1 32B': 'olmo-3-1-32b-instruct',
  'Qwen 3 8B': 'qwen3-8b',
  'Qwen 3 32B': 'qwen3-32b',
  'Llama 3.1 8B': 'llama-3-1-8b',
  'Llama 3.1 70B': 'llama-3-1-70b-instruct',
  'GPT-4.1': 'gpt-4-1',
  'GPT-5 Nano': 'gpt-5-nano',
  'GPT-5 Chat': 'gpt-5-chat',
  'GPT-5.2': 'gpt-5-2',
};

export default {
  benchmark: 'turnwiseeval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TurnWiseEval (arXiv:2603.16759, Table 1), licensed under CC BY 4.0.',
  stats: {
    tw_self: {
      name: 'TW-Self Win Rate',
      unit: '%',
      better: 'higher',
      note: 'Pairwise win rate of multi-turn responses against the same model single-turn response.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:/i.test(t.caption) &&
        t.rows.some((r) => /Olmo 3\.1 32B/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('turnwiseeval: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [twAbsolute, , , twSelf] = nums;
      const isQwen3 = /^Qwen 3 /i.test(raw);
      const model =
        /^Olmo 3 7B$/i.test(raw)
          ? 'Olmo 3 7B Instruct'
          : KNOWN[raw]
            ? raw
            : guardSnapshot(raw);
      rows.push({
        model,
        score: twAbsolute,
        ...(isQwen3 ? { setting: 'non-thinking' } : {}),
        metrics: {
          tw_self: twSelf,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`turnwiseeval: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
