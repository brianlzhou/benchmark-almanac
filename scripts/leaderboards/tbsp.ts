import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.02174';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3-30B-Instruct': 'qwen3-30b-a3b-instruct-jul-2025',
  'Qwen3-30B-Thinking': 'qwen3-30b-a3b-thinking-jul-2025',
  'Olmo3.1-32B-Instruct': 'olmo-3-1-32b-instruct',
  'Mistral-Nemo-Instruct': 'mistral-nemo',
  'Phi-4': 'phi-4',
  'Llama-3.1-8B': 'llama-3-1-8b',
  'Llama-3.3-70B': 'llama-3-3-70b-instruct',
  'gpt-oss-20b': 'gpt-oss-20b',
  'gpt-oss-120b': 'gpt-oss-120b',
  'DeepSeek-V3.2': 'deepseek-v3-2',
  'DeepSeek-V3.2-Spec.': 'deepseek-v3-2-speciale',
  'GPT-5-Nano': 'gpt-5-nano',
  'GPT-5-Mini': 'gpt-5-mini',
  'GPT-5-Chat': 'gpt-5-chat',
  'Grok-4-Fast': 'grok-4-fast',
  'Claude-Haiku-4.5': 'claude-haiku-4-5',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
};

export default {
  benchmark: 'tbsp',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TBSP (arXiv:2604.02174, Table 1), available under the arXiv perpetual non-exclusive license.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:/i.test(t.caption) &&
        t.rows.some((r) => /Claude-Sonnet-4\.5/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('tbsp: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 2) continue;
      const spr = nums[1];

      let model: string;
      let setting: string | undefined;
      if (/^grok-4-fast-nr\.?$/i.test(raw)) {
        model = 'Grok-4-Fast';
        setting = 'non-reasoning';
      } else if (/^GPT-5\.[12]-Chat$/i.test(raw)) {
        model = `${raw} (variant unspecified)`;
      } else {
        model = KNOWN[raw] ? raw : guardSnapshot(raw);
      }

      rows.push({
        model,
        score: spr,
        ...(setting ? { setting } : {}),
      });
    }
    if (rows.length !== 23) throw new Error(`tbsp: expected 23 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
