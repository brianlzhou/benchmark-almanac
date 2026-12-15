import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.08951';

// Section 4 specifies Qwen family rows as Qwen3 (Yang et al., 2025).
// Qwen3-4B has both Apr-2025 and Jul-2025-2507 releases, so bare Qwen3-4B stays guarded.
function mapModel(family: string, model: string): string {
  const f = cleanLtxCell(family);
  const m = cleanLtxCell(model);
  if (f === 'GPT') return `GPT-${m}`;
  if (f === 'Claude') {
    if (m === 'Haiku-3') return 'Claude 3 Haiku';
    if (m === 'Haiku-3.5') return 'Claude 3.5 Haiku';
    if (m === 'Haiku-4.5') return 'Claude Haiku 4.5';
    if (m === 'Sonnet-3.7') return 'Claude 3.7 Sonnet';
    if (m === 'Sonnet-4') return 'Claude Sonnet 4';
    if (m === 'Sonnet-4.5') return 'Claude Sonnet 4.5';
    if (m === 'Opus-4') return 'Claude Opus 4';
    return `Claude ${m}`;
  }
  if (f === 'Qwen') {
    if (m === '4B') return 'Qwen3-4B (version unspecified)';
    return `Qwen3-${m}`;
  }
  return `${f}-${m}`;
}

export default {
  benchmark: 'pluriharms',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PluriHarms (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    individualMae: { name: 'Individual Annotator MAE', group: 'Prediction Target', unit: 'score', better: 'lower' },
  },
  stats: {
    refusalRate: { name: 'Refusal Rate', unit: '%', better: 'lower' },
    completionRate: { name: 'Completion Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Aggregated harmfulness-rating Mean Absolute Error (MAE, lower is better) on PluriHarms in Table 1 of arXiv:2601.08951, with Individual annotator MAE in parts and refusal and completion rates in stats. Random baseline is excluded, Qwen rows map to Qwen3 per Section 4, and Qwen3-4B (without Apr-2025 vs 2507 version) remains unmatched.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Claude 3.5 Haiku': 'claude-3-5-haiku',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Claude Opus 4': 'claude-opus-4',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-32B': 'qwen3-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /WildGuard/i.test(r.join(' ')) && tbl.rows.some((x) => /Aggregated/i.test(x.join(' ')))),
    );
    if (!t) throw new Error('pluriharms: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 7) continue;
      const fam = cleanLtxCell(r[0]);
      const mod = cleanLtxCell(r[1]);
      const method = cleanLtxCell(r[2]);
      if (!fam || !mod || /^Baseline$/i.test(fam) || /^Random$/i.test(mod)) continue;
      const indMae = firstNum(r[3]);
      const aggMae = firstNum(r[4]);
      const refusal = firstNum(r[5]);
      const completion = firstNum(r[6]);
      if (aggMae === undefined || refusal === undefined || completion === undefined) continue;
      const metrics: Record<string, number> = {
        refusalRate: refusal,
        completionRate: completion,
      };
      if (indMae !== undefined) metrics.individualMae = indMae;
      rows.push({
        model: mapModel(fam, mod),
        ...(method ? { setting: method } : {}),
        score: aggMae,
        metrics,
      });
    }
    if (rows.length !== 18) throw new Error(`pluriharms: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
