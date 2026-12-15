import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.01479';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Llama-4-Scout-17B': 'llama-4-scout',
  'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  'Qwen3-32B': 'qwen3-32b',
  'Qwen3-14B': 'qwen3-14b',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  'Qwen-14B': 'qwen-14b',
  'Ministral-3-14B-Instruct': 'ministral-3-14b',
  'DeepSeek-V3.1': 'deepseek-v3-1',
  'gpt-5': 'gpt-5',
  'gemini-3-flash': 'gemini-3-flash',
  'claude-sonnet-4-5': 'claude-sonnet-4-5',
};

export default {
  benchmark: 'ebisu-japanese-finance',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Ebisu (arXiv:2602.01479, Table 4 and Section 4.1), licensed under CC BY 4.0.',
  parts: {
    jf_icr_acc: { name: 'JF-ICR Accuracy', group: 'Tasks', unit: '%', better: 'higher' },
    jf_te_f1: { name: 'JF-TE F1', group: 'Tasks', unit: '%', better: 'higher' },
    jf_te_hr1: { name: 'JF-TE HitRate@1', group: 'JF-TE HitRate', unit: '%', better: 'higher' },
    jf_te_hr5: { name: 'JF-TE HitRate@5', group: 'JF-TE HitRate', unit: '%', better: 'higher' },
    jf_te_hr10: { name: 'JF-TE HitRate@10', group: 'JF-TE HitRate', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Mean Avg score scaled from 0 to 1 proportions to percentages (%) across JF-ICR and JF-TE on Ebisu from Table 4 of arXiv:2602.01479. Higher is better. Per Section 4.1, Qwen3-235B-A22B-Instruct is FP8-quantized (Qwen3-235B-A22B-Instruct-2507-FP8) and remains unlinked alongside undated gpt-4o and Kimi-K2-Instruct. In Table 4, gpt-5, gemini-3-flash, and FinMA-7B scored 0% on JF-TE.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 4:\s*LLM performance on the Ebisu benchmark/i.test(t.caption) &&
        t.rows.some((r) => /Llama-4-Scout-17B/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('ebisu-japanese-finance: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Model|Open-source General Models|Proprietary Models|English Financial Models|Japanese General Models|Japanese Financial Model)/i.test(
          raw,
        )
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [acc, f1, hr1, hr5, hr10, avg] = nums;

      let model: string;
      if (raw === 'Qwen3-235B-A22B-Instruct') {
        model = 'Qwen3-235B-A22B-Instruct-2507-FP8';
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        score: round(avg * 100, 2),
        metrics: {
          jf_icr_acc: round(acc * 100, 2),
          jf_te_f1: round(f1 * 100, 2),
          jf_te_hr1: round(hr1 * 100, 2),
          jf_te_hr5: round(hr5 * 100, 2),
          jf_te_hr10: round(hr10 * 100, 2),
        },
      });
    }
    if (rows.length !== 22) {
      throw new Error(`ebisu-japanese-finance: expected 22 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
