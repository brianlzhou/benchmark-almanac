import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.22931';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Claude-Sonnet-4': 'claude-sonnet-4',
  'Hunyuan-MT-7B': 'hunyuan-mt-7b',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Aya-Expanse-8B': 'aya-expanse-8b',
  'Gemma3-4B': 'gemma-3-4b',
  'Gemma3-12B': 'gemma-3-12b',
  'Gemma3-27B': 'gemma-3-27b',
  'Qwen3-1.7B': 'qwen3-1-7b',
  'Qwen3-4B': 'qwen3-4b',
  'Qwen3-4B-Ins': 'qwen3-4b-instruct-2507',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3-32B': 'qwen3-32b',
  'Qwen3-30B-A3B': 'qwen3-30b-a3b',
  'Qwen3-30B-A3B-Ins': 'qwen3-30b-a3b-instruct-jul-2025',
  'Qwen3-235B-A22B': 'qwen3-235b-a22b',
};

export default {
  benchmark: 'csm-mtbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from CSM-MTBench (arXiv:2601.22931, Tables 2 and 3), licensed under CC BY-NC-SA 4.0.',
  headline:
    'Fun Posts average Slang Success Rate (SSR, %) across five Chinese-to-foreign translation pairs from Table 2, with Fun Posts XCOMET and Social Snippets metrics from Table 3 in stats.',
  parts: {
    zh_es: { name: 'Chinese to Spanish (SSR)', group: 'Language Pair' },
    zh_fr: { name: 'Chinese to French (SSR)', group: 'Language Pair' },
    zh_ja: { name: 'Chinese to Japanese (SSR)', group: 'Language Pair' },
    zh_ko: { name: 'Chinese to Korean (SSR)', group: 'Language Pair' },
    zh_ru: { name: 'Chinese to Russian (SSR)', group: 'Language Pair' },
  },
  stats: {
    fun_xcomet: { name: 'Fun Posts XCOMET', unit: '%', better: 'higher' },
    snippets_xcomet: { name: 'Social Snippets XCOMET', unit: '%', better: 'higher' },
    snippets_es: { name: 'Social Snippets Embedding Similarity', unit: '%', better: 'higher' },
    snippets_gemba: { name: 'Social Snippets GEMBA-Stars', unit: 'score', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl2 = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        /Fun Posts/i.test(t.caption) &&
        t.rows.some((r) => /Hunyuan-MT-7B/i.test(r[0] ?? '')),
    );
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        /Social Snippets/i.test(t.caption) &&
        t.rows.some((r) => /Hunyuan-MT-7B/i.test(r[0] ?? '')),
    );
    if (!tbl2) throw new Error('csm-mtbench: Table 2 not found');

    const snippets = new Map<string, [number, number, number]>();
    if (tbl3) {
      for (const r of tbl3.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length >= 13) {
          snippets.set(raw, [nums[10], nums[11], nums[12]]);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl2.rows) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open-source General-purpose LLMs') open = true;
      if (raw === 'Closed-source LLM APIs') open = false;
      if (raw === 'Translation-specialized Models') open = undefined;
      if (
        !raw ||
        isRefRow(raw) ||
        /^(Closed-source LLM APIs|Translation-specialized Models|Open-source General-purpose LLMs)$/i.test(
          raw,
        )
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;
      const [, ssrEs, , ssrFr, , ssrJa, , ssrKo, , ssrRu, avgXcomet, avgSsr] = nums;
      const sn = snippets.get(raw);
      const metrics: Record<string, number> = {
        zh_es: ssrEs,
        zh_fr: ssrFr,
        zh_ja: ssrJa,
        zh_ko: ssrKo,
        zh_ru: ssrRu,
        fun_xcomet: avgXcomet,
      };
      if (sn) {
        metrics.snippets_xcomet = sn[0];
        metrics.snippets_es = sn[1];
        metrics.snippets_gemba = sn[2];
      }
      const isQwen3Hybrid = /^Qwen3-(?:1\.7B|4B|8B|32B|30B-A3B|235B-A22B)$/i.test(raw);
      rows.push({
        model: KNOWN[raw] ? raw : guardSnapshot(raw),
        score: avgSsr,
        ...(open !== undefined ? { open } : {}),
        ...(isQwen3Hybrid ? { setting: 'non-thinking' } : {}),
        metrics,
      });
    }
    if (rows.length !== 22) throw new Error(`csm-mtbench: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
