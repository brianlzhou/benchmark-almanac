import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.15495';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Llama-3.2 (1B)': 'llama-3-2-1b',
  'Llama-3.2 (3B)': 'llama-3-2-3b',
  'Llama-3.2 (11B)': 'llama-3-2-11b',
  'Qwen-3 (1.7B)': 'qwen3-1-7b',
  'Qwen-3 (4B)': 'qwen3-4b',
  'Qwen-3 (8B)': 'qwen3-8b',
  'GPT-4.1-mini': 'gpt-4-1-mini',
  'o4-mini': 'o4-mini',
};

export default {
  benchmark: 'track-knowledge-conflict',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TRACK (arXiv:2601.15495, Table 3 and Section 5.1), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    wiki_hp: { name: 'WIKI Holistic Pass', group: 'Holistic Pass', unit: '%', better: 'higher' },
    code_hp: { name: 'CODE Holistic Pass', group: 'Holistic Pass', unit: '%', better: 'higher' },
    math_hp: { name: 'MATH Holistic Pass', group: 'Holistic Pass', unit: '%', better: 'higher' },
    wiki_ap: { name: 'WIKI Answer Pass', group: 'Answer Pass', unit: '%', better: 'higher' },
    code_ap: { name: 'CODE Answer Pass', group: 'Answer Pass', unit: '%', better: 'higher' },
    math_ap: { name: 'MATH Answer Pass', group: 'Answer Pass', unit: '%', better: 'higher' },
    wiki_fke: { name: 'WIKI Full Knowledge Entailment', group: 'Knowledge Entailment', unit: '%', better: 'higher' },
    code_fke: { name: 'CODE Full Knowledge Entailment', group: 'Knowledge Entailment', unit: '%', better: 'higher' },
    math_fke: { name: 'MATH Full Knowledge Entailment', group: 'Knowledge Entailment', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean Holistic Pass (%) across WIKI, CODE, and MATH scenarios (500 questions each) under open-book knowledge injection (Append, Append-Thinking, MeLLo, and FT-CK) on TRACK from Table 3 of arXiv:2601.15495. Higher is better. Exact OpenAI snapshots are gpt-4.1-mini-2025-04-14 (Append) and o4-mini-2025-04-16 (Append-Thinking) per Section 5.1 and 6.1, Qwen-3 (4B) is the April 2025 hybrid thinking release, and LoRA fine-tuned FT-CK models remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Main results of knowledge injection methods/i.test(t.caption) &&
        t.rows.some((r) => /Llama-3\.2 \(1B\)/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('track-knowledge-conflict: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let currentBackbone = '';
    for (const r of tbl.rows) {
      const col0 = (r[0] ?? '').trim();
      const method = (r[1] ?? '').trim();
      if (/^Backbone Model$/i.test(col0) || /^HP$/i.test(r[2] ?? '')) continue;
      if (col0) currentBackbone = col0;
      if (!currentBackbone || !method) continue;
      // Exclude closed-book Base Model baseline (does not receive conflicting facts)
      if (/^Base Model$/i.test(method)) continue;

      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 9) continue;
      const [wikiHp, wikiAp, wikiFke, codeHp, codeAp, codeFke, mathHp, mathAp, mathFke] = nums;

      let model: string;
      let setting: string | undefined;
      if (/GPT-4\.1-mini|o4-mini/i.test(currentBackbone)) {
        if (/^Append-T$/i.test(method)) {
          model = 'o4-mini';
          setting = 'Append-Thinking';
        } else {
          model = 'GPT-4.1-mini';
          setting = method;
        }
      } else if (/^FT-CK$/i.test(method)) {
        model = `${currentBackbone}+FT-CK`;
      } else {
        model = currentBackbone;
        setting = /^Append-T$/i.test(method) ? 'Append-Thinking' : method;
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((wikiHp + codeHp + mathHp) / 3, 2),
        metrics: {
          wiki_hp: wikiHp,
          code_hp: codeHp,
          math_hp: mathHp,
          wiki_ap: wikiAp,
          code_ap: codeAp,
          math_ap: mathAp,
          wiki_fke: wikiFke,
          code_fke: codeFke,
          math_fke: mathFke,
        },
      });
    }
    if (rows.length !== 23) {
      throw new Error(`track-knowledge-conflict: expected 23 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
