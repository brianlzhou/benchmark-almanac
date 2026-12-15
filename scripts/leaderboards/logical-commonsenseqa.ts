import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.16504';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'LLaMA-3.3-70B': 'llama-3-3-70b-instruct',
  'LLaMA-3.1-8B': 'llama-3-1-8b',
  'Qwen2.5-7B': 'qwen2-5-7b',
  'Gemini-3-Flash-Preview': 'gemini-3-flash',
};

export default {
  benchmark: 'logical-commonsenseqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Logical-CommonsenseQA (arXiv:2601.16504, Table 3), licensed under CC BY 4.0.',
  parts: {
    and_f1: { name: 'AND Macro-F1', group: 'Logical Relation', unit: '%', better: 'higher' },
    or_f1: { name: 'OR Macro-F1', group: 'Logical Relation', unit: '%', better: 'higher' },
    neither_nor_f1: { name: 'NEITHER/NOR Macro-F1', group: 'Logical Relation', unit: '%', better: 'higher' },
    mixed_f1: { name: 'Mixed Macro-F1', group: 'Logical Relation', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean Macro-F1 (%) across AND, OR, NEITHER/NOR, and Mixed logical relations on the human-validated Logical-CommonsenseQA test set from Table 3 of arXiv:2601.16504. Higher is better. Undated Gemini-2.5-Flash and task fine-tuned models remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Macro-F1 on the human-validated test set/i.test(t.caption) &&
        t.rows.some((r) => /Gemini-3-Flash-Preview/i.test(r.join(' '))),
    );
    if (!tbl) throw new Error('logical-commonsenseqa: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const paradigm = (r[0] ?? '').trim();
      const rawModel = (r[1] ?? '').trim();
      if (!paradigm || !rawModel || /^Paradigm$/i.test(paradigm)) continue;
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [andF1, orF1, nnF1, mixF1] = nums;

      let model: string;
      let setting: string | undefined;
      if (/^Fine-tuned$/i.test(paradigm)) {
        model = `${rawModel}+FT`;
      } else {
        model = ALIASES[rawModel] ? rawModel : guardSnapshot(rawModel);
        setting = paradigm;
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((andF1 + orF1 + nnF1 + mixF1) / 4, 2),
        metrics: {
          and_f1: andF1,
          or_f1: orF1,
          neither_nor_f1: nnF1,
          mixed_f1: mixF1,
        },
      });
    }
    if (rows.length !== 11) {
      throw new Error(`logical-commonsenseqa: expected 11 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
