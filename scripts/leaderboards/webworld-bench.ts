import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2602.14721';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Claude-Sonnet-4.5') return 'Claude Sonnet 4.5';
  if (s === 'Claude-Opus-4.1') return 'Claude Opus 4.1';
  if (s === 'Gemini-3-Pro') return 'Gemini 3 Pro';
  return s;
}

export default {
  benchmark: 'webworld-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WebWorld-Bench (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    avgTuring: { name: 'Average Turing Score', group: 'Summary', unit: 'score', better: 'higher' },
    longHorizon: { name: 'Long-Horizon Factuality', group: 'Dimensions', unit: 'score', better: 'higher' },
    baseSem: { name: 'Base Semantics Factuality', group: 'Dimensions', unit: 'score', better: 'higher' },
    fineGrain: { name: 'Fine-Grain Sensitivity Factuality', group: 'Dimensions', unit: 'score', better: 'higher' },
    multiTab: { name: 'Multi-Tab Factuality', group: 'Dimensions', unit: 'score', better: 'higher' },
    xml: { name: 'XML Format Factuality', group: 'Multi-Format Robustness', unit: 'score', better: 'higher' },
    htmlFmt: { name: 'HTML Format Factuality', group: 'Multi-Format Robustness', unit: 'score', better: 'higher' },
    markdown: { name: 'Markdown Format Factuality', group: 'Multi-Format Robustness', unit: 'score', better: 'higher' },
    playwright: { name: 'Playwright Format Factuality', group: 'Multi-Format Robustness', unit: 'score', better: 'higher' },
    web2nal: { name: 'Web2NAL Factuality', group: 'Dimensions', unit: 'score', better: 'higher' },
  },
  headline:
    'Average Factuality score (0 to 100 scale) across all nine WebWorld-Bench web simulation dimensions in Table 3 of arXiv:2602.14721, with Average Turing score and per-dimension factuality scores in parts. Higher is better. Undated GPT-4o is guarded, and WebWorld-trained and specialist web-world models stay separate from off-the-shelf catalog checkpoints.',
  aliases: {
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Claude Opus 4.1': 'claude-opus-4-1',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-32B': 'qwen3-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Long-Horizon/i.test(r.join(' ')) && /Web2NAL/i.test(r.join(' '))),
    );
    if (!t) throw new Error('webworld-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 21) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^(?:Model|Proprietary|Open-source|Ours)/i.test(raw)) continue;
      const nums = r.slice(1, 21).map((c) => firstNum(c));
      if (nums.some((n) => n === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[18],
        metrics: {
          avgTuring: v[19],
          longHorizon: v[0],
          baseSem: v[2],
          fineGrain: v[4],
          multiTab: v[6],
          xml: v[8],
          htmlFmt: v[10],
          markdown: v[12],
          playwright: v[14],
          web2nal: v[16],
        },
      });
    }
    if (rows.length !== 13) throw new Error(`webworld-bench: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
