import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.20785';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw).replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+\[\d+\]\s*$/, '').trim();
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  return s;
}

export default {
  benchmark: 'videosiah-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VideoSIAH-Eval / LongVT (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  headline:
    'Long-video QA accuracy (%) on VideoSIAH-Eval in Table 2 of arXiv:2511.20785 across proprietary LMMs and sparse or dense frame-sampling open-source baselines. Higher is better. Gemini 1.5 Pro (unreported on VideoSIAH-Eval) is omitted, undated GPT-4o is guarded, and LongVT fine-tuned checkpoints remain separate from base Qwen2.5-VL-7B.',
  aliases: {
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.length >= 18 &&
        tbl.rows.some((r) => /VideoSIAH-Eval/i.test(r.join(' ')) && /LVBench/i.test(r.join(' '))),
    );
    if (!t) throw new Error('videosiah-eval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let setting: string | undefined;
    for (const r of t.rows.slice(2)) {
      const first = cleanLtxCell(r[0] ?? '');
      if (/Proprietary LMMs/i.test(first)) {
        setting = undefined;
        continue;
      }
      if (/Sparse Frame Sampling/i.test(first)) {
        setting = 'Sparse Frame Sampling';
        continue;
      }
      if (/Dense Frame Sampling/i.test(first)) {
        setting = 'Dense Frame Sampling';
        continue;
      }
      if (!first || r.length < 10) continue;
      const score = firstNum(r[8]);
      if (score === undefined) continue;
      rows.push({
        model: mapModel(first),
        ...(setting ? { setting } : {}),
        score,
      });
    }
    if (rows.length !== 14) throw new Error(`videosiah-eval: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
