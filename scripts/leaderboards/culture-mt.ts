import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.25626';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini\s*3$/i.test(s)) return 'Gemini 3 (variant unspecified)';
  if (/^Qwen3-235B-A22B$/i.test(s)) return 'Qwen3-235B-A22B (snapshot unspecified)';
  if (/^Qwen3-4B$/i.test(s)) return 'Qwen3-4B (snapshot unspecified)';
  if (/^Ours-32B$/i.test(s)) return 'CULTURE-MT-32B';
  if (/^Ours-8B$/i.test(s)) return 'CULTURE-MT-8B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'culture-mt',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CULTURE-MT (arXiv:${ARXIV}) HTML Tables 5 and 7 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Average cultural-effectiveness score (0 to 3 scale) across all 1,002 user-generated-content translation samples from Table 5, with effective/ineffective translation rates and CULTURE-MT BLEU, ChrF, and COMET scores from Table 7 in stats.',
  aliases: {
    'GPT-5': 'gpt-5',
    'Deepseek V3.2': 'deepseek-v3-2',
    'GLM 4.6v': 'glm-4-6v',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-1.7B': 'qwen3-1-7b',
    'Qwen3-0.6B': 'qwen3-0-6b',
  },
  stats: {
    effRate: { name: 'Effective Translation Rate (Score 2-3)', unit: '%', better: 'higher' },
    ineffRate: { name: 'Ineffective Translation Rate (Score 0-1)', unit: '%', better: 'lower' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    chrf: { name: 'ChrF', unit: 'score', better: 'higher' },
    comet: { name: 'COMET', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /cultural effectiveness/i.test(x.caption),
    );
    if (!t5) throw new Error('culture-mt: Table 5 not found');

    const t7 = tables.find(
      (x) => /Table 7\b/i.test(x.caption) && /CULTURE-MT/i.test(x.caption) && /BLEU/i.test(x.caption),
    );
    const autoMap = new Map<string, { bleu?: number; chrf?: number; comet?: number }>();
    if (t7) {
      for (const r of t7.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const bleu = firstNum(r[1]);
        const chrf = firstNum(r[2]);
        const comet = firstNum(r[3]);
        if (bleu === undefined && chrf === undefined && comet === undefined) continue;
        autoMap.set(normalizeModel(raw).toLowerCase(), { bleu, chrf, comet });
      }
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    let params: number | undefined;
    for (const r of t5.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (/^Close[d]?-source LLMs$/i.test(raw)) {
        open = false;
        params = undefined;
        continue;
      }
      if (/^Open-source (Base|Translation) LLMs/i.test(raw)) {
        open = true;
        // The base group is only a size band (>100B).
        params = raw === 'Open-source Translation LLMs (7B)' ? 7 : undefined;
        continue;
      }
      if (/^(Qwen3 Series|UGC Translation)/i.test(raw)) {
        open = undefined;
        params = undefined;
        continue;
      }
      if (!raw || /Close-source|Open-source|Qwen3 Series|UGC Translation/i.test(raw) || isRefRow(raw)) {
        continue;
      }
      const avg = firstNum(r[7]);
      if (avg === undefined) continue;

      const model = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      const ineff = firstNum(r[1]);
      const eff = firstNum(r[2]);
      if (eff !== undefined) metrics.effRate = round(eff, 2);
      if (ineff !== undefined) metrics.ineffRate = round(ineff, 2);

      const auto = autoMap.get(model.toLowerCase());
      if (auto?.bleu !== undefined) metrics.bleu = round(auto.bleu, 2);
      if (auto?.chrf !== undefined) metrics.chrf = round(auto.chrf, 2);
      if (auto?.comet !== undefined) metrics.comet = round(auto.comet, 2);

      rows.push({
        model,
        ...(open !== undefined ? { open } : {}),
        ...(params !== undefined ? { params } : {}),
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 15) throw new Error(`culture-mt: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
