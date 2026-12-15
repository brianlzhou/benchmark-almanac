import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.14265';

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

// Paper writes "claude4" / "claude-4" without specifying Sonnet vs Opus.
const MODEL_MAP: Record<string, string> = {
  claude4: 'Claude 4 (variant unspecified)',
  gpt5: 'GPT-5',
  grok4: 'Grok-4',
  gemini25flash: 'Gemini-2.5-Flash',
  gemini25pro: 'Gemini-2.5-Pro',
  o3: 'o3',
  o4mini: 'o4-mini',
};

export default {
  benchmark: 'morphobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MorphoBench (arXiv:${ARXIV}) HTML Tables 2 and 4, licensed under CC BY 4.0.`,
  headline:
    'Accuracy (%) on the full Morpho-v0 dataset (1,307 questions) from Table 2, with adapted benchmark variants (Morpho-R Lite, Morpho-R Complex, multimodal Morpho-v0*, and Morpho-P Perturbed) and Table 4 subject accuracies in parts.',
  parts: {
    rLite: { name: 'Morpho-R (Lite)', group: 'Variant' },
    rComplex: { name: 'Morpho-R (Complex)', group: 'Variant' },
    v0Multimodal: { name: 'Morpho-v0* (Multimodal)', group: 'Variant' },
    pPerturbed: { name: 'Morpho-P (Perturbed)', group: 'Variant' },
    mathematics: { name: 'Mathematics', group: 'Subject' },
    engineering: { name: 'Engineering', group: 'Subject' },
    naturalSciences: { name: 'Natural Sciences', group: 'Subject' },
    socialSciences: { name: 'Social Sciences', group: 'Subject' },
    other: { name: 'Other', group: 'Subject' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /progressive versions/i.test(x.caption),
    );
    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /Cross-disciplinary/i.test(x.caption),
    );
    if (!t2) throw new Error('morphobench: Table 2 not found');

    const subjMap = new Map<string, Record<string, number>>();
    if (t4) {
      const sKeys = ['mathematics', 'engineering', 'naturalSciences', 'socialSciences', 'other'] as const;
      for (const r of t4.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || /^Total/i.test(raw) || isRefRow(raw)) continue;
        const rec: Record<string, number> = {};
        for (let i = 0; i < sKeys.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) rec[sKeys[i]] = round(v, 2);
        }
        subjMap.set(normKey(raw), rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const rLite = firstNum(r[1]);
      const v0 = firstNum(r[2]);
      const rComplex = firstNum(r[3]);
      const v0Star = firstNum(r[4]);
      const pPert = firstNum(r[5]);
      if (v0 === undefined) continue;

      const k = normKey(raw);
      const model = guardSnapshot(MODEL_MAP[k] ?? raw);
      const metrics: Record<string, number> = {};
      if (rLite !== undefined) metrics.rLite = round(rLite, 2);
      if (rComplex !== undefined) metrics.rComplex = round(rComplex, 2);
      if (v0Star !== undefined) metrics.v0Multimodal = round(v0Star, 2);
      if (pPert !== undefined) metrics.pPerturbed = round(pPert, 2);

      const subj = subjMap.get(k);
      if (subj) Object.assign(metrics, subj);

      rows.push({
        model,
        score: round(v0, 2),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`morphobench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
