import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.03400';

function mapEntry(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (/^GPT\s*5\.2\s*\(none\)$/i.test(s)) return { model: 'GPT-5.2', setting: 'none' };
  if (/^Gemini\s*2\.5\s*Flash$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Flash') };
  if (/^Gemini\s*2\.5\s*Pro$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Pro') };
  if (/^Llama\s*4\s*Scout\s*\(17B\)$/i.test(s)) return { model: 'Llama 4 Scout' };
  if (/^Qwen\s*3\s*VL\s*\(235B\)$/i.test(s)) return { model: guardSnapshot('Qwen3-VL-235B') };
  if (/^Grok\s*4\.1\s*Fast\s*\(reasoning\)$/i.test(s)) return { model: 'Grok 4.1 Fast', setting: 'reasoning' };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: 'eye-q',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EYE-Q (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    basicEn: { name: 'Basic Setup English', group: 'Basic Setup', unit: '%', better: 'higher' },
    basicFa: { name: 'Basic Setup Persian', group: 'Basic Setup', unit: '%', better: 'higher' },
    basicAr: { name: 'Basic Setup Arabic', group: 'Basic Setup', unit: '%', better: 'higher' },
    basicCl: { name: 'Basic Setup Cross-Lingual', group: 'Basic Setup', unit: '%', better: 'higher' },
    fewShotCot: { name: 'Few-Shot CoT Mean', group: 'Prompting Setups', unit: '%', better: 'higher' },
    iterRefinement: { name: 'Iterative Refinement Mean', group: 'Prompting Setups', unit: '%', better: 'higher' },
    partialReveal: { name: 'Partial Character Reveal Mean', group: 'Prompting Setups', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean Basic-setup exact-match accuracy (%) across English, Persian, Arabic, and Cross-Lingual visual rebus splits in Table 2 of EYE-Q (arXiv:2601.03400), with per-language Basic accuracy and Few-Shot CoT, Iterative Refinement, and Partial Character Reveal averages in parts. Higher is better. Undated Gemini 2.5 Flash, Gemini 2.5 Pro, and variant-unspecified Qwen3-VL-235B are guarded.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Llama 4 Scout': 'llama-4-scout',
    'Grok 4.1 Fast': 'grok-4-1-fast',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Basic setup/i.test(r.join(' ')) && /Iterative Refinement/i.test(r.join(' '))),
    );
    if (!t) throw new Error('eye-q: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 17) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw) continue;
      const nums = r.slice(1, 17).map((c) => firstNum(c));
      if (nums.some((n) => n === undefined)) continue;
      const v = nums as number[];
      const avg4 = (i: number) => round((v[i] + v[i + 1] + v[i + 2] + v[i + 3]) / 4, 2);
      const { model, setting } = mapEntry(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg4(0),
        metrics: {
          basicEn: v[0],
          basicFa: v[1],
          basicAr: v[2],
          basicCl: v[3],
          fewShotCot: avg4(4),
          iterRefinement: avg4(8),
          partialReveal: avg4(12),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`eye-q: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
