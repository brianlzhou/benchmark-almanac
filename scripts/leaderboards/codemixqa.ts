import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.07153';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Gemma3 12B': 'gemma-3-12b',
  'Gemma3 27B': 'gemma-3-27b',
  'Llama3.3 70B Instruct': 'llama-3-3-70b-instruct',
  'GPT-OSS 20B': 'gpt-oss-20b',
  'GPT-OSS 120B': 'gpt-oss-120b',
  'GPT-4.1': 'gpt-4-1',
};

function cleanModel(raw: string): string {
  if (KNOWN[raw]) return raw;
  if (/^(?:Olmo 3(?:\.1)? 32B|Qwen3 4B|Qwen3 30B A3B)$/i.test(raw)) {
    return `${raw} (variant unspecified)`;
  }
  return guardSnapshot(raw);
}

export default {
  benchmark: 'codemixqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from CodeMixQA (arXiv:2601.07153, Table 3), licensed under CC BY 4.0.',
  parts: {
    random: { name: 'Random Switching', group: 'Perturbation' },
    selective: { name: 'Selective Switching', group: 'Perturbation' },
    grammar_src: { name: 'Grammar Forcing (Source)', group: 'Perturbation' },
    grammar_tgt: { name: 'Grammar Forcing (Target)', group: 'Perturbation' },
  },
  stats: {
    no_perturb: {
      name: 'Unperturbed Baseline F1',
      unit: '%',
      better: 'higher',
      note: 'F1 score on the original English questions without code-switching perturbation.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Llama3\.3 70B Instruct/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('codemixqa: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [noPerturb, random, selective, grammarSrc, grammarTgt, avg] = nums;
      rows.push({
        model: cleanModel(raw),
        score: avg,
        metrics: {
          random,
          selective,
          grammar_src: grammarSrc,
          grammar_tgt: grammarTgt,
          no_perturb: noPerturb,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`codemixqa: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
