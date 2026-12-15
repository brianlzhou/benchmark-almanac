import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.02536';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Amazon Nova Lite': 'amazon-nova-lite',
};

function cleanModel(raw: string): string {
  if (KNOWN[raw]) return raw;
  if (/^LLaVA-NeXT-Video$/i.test(raw)) return 'LLaVA-NeXT-Video (size unspecified)';
  if (/^Mini-?CPM-o$/i.test(raw)) return 'MiniCPM-o (version unspecified)';
  if (/^Qwen2\.5-?VL$/i.test(raw)) return 'Qwen2.5-VL (size unspecified)';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'movierecapsqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MovieRecapsQA (arXiv:2601.02536, Table 4), licensed under CC BY-NC-ND 4.0.',
  headline:
    'Reference-free Factuality score (0 to 5 scale) from Table 4, with Relevance and auxiliary automatic metrics in stats. Models without specified snapshots or parameter sizes remain unlinked.',
  stats: {
    relevance: { name: 'Relevance (0-5)', unit: 'score', better: 'higher' },
    helmet_fluency: { name: 'HELMET Fluency', unit: 'score', better: 'higher' },
    helmet_correctness: { name: 'HELMET Correctness', unit: 'score', better: 'higher' },
    g_eval: { name: 'G-Eval', unit: 'score', better: 'higher' },
    rouge_l: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    bertscore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    bartscore: { name: 'BARTScore', unit: 'score', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 4:/i.test(t.caption) &&
        t.rows.some((r) => /Amazon Nova Lite/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('movierecapsqa: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /human/i.test(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [rougeL, bertscore, bartscore, gEval, fluency, correctness, factuality, relevance] =
        nums;
      rows.push({
        model: cleanModel(raw),
        score: factuality,
        metrics: {
          relevance,
          helmet_fluency: fluency,
          helmet_correctness: correctness,
          g_eval: gEval,
          rouge_l: rougeL,
          bertscore,
          bartscore,
        },
      });
    }
    if (rows.length !== 7) throw new Error(`movierecapsqa: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
