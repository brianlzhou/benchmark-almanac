import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.27805';

// Table 6 lists exact versions: Qwen2.5-3B-Instruct (kept unaliased so Instruct is not credited to base qwen2-5-3b),
// Qwen3-4B-Instruct (qwen3-4b-instruct-2507), LLaMA3.1-8B-Instruct, and DeepSeek-R1 (API undated, stays guarded).
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-3B-instruct': 'Qwen2.5-3B-Instruct',
  'Qwen3-4B-instruct': 'Qwen3-4B-Instruct',
  'Llama3.1-8B-instruct': 'Llama-3.1-8B-Instruct',
};

interface SplitAcc {
  ea: number;
  is: number;
  da: number;
  eg: number;
  mean: number;
}

export default {
  benchmark: 'childeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChildEval (arXiv:${ARXIV}) HTML Tables 4 and 6, licensed under CC BY-NC-SA 4.0.`,
  headline:
    'Unweighted mean Child-Oriented Evaluation score (%) across Explicit and Implicit splits and four dimensions (Emotional Alignment, Interaction Scaffolding, Developmental Appropriateness, Engagement) from Table 4, separated by persona setting.',
  parts: {
    explicitMean: { name: 'Explicit Preference Mean', group: 'Split' },
    implicitMean: { name: 'Implicit Preference Mean', group: 'Split' },
    ea: { name: 'Emotional Alignment (EA)', group: 'Dimension' },
    is: { name: 'Interaction Scaffolding (IS)', group: 'Dimension' },
    da: { name: 'Developmental Appropriateness (DA)', group: 'Dimension' },
    eg: { name: 'Engagement (EG)', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /child-oriented evaluation/i.test(x.caption),
    );
    if (!t4) throw new Error('childeval: Table 4 not found');

    const byModel = new Map<
      string,
      {
        expNo?: SplitAcc;
        expWith?: SplitAcc;
        impNo?: SplitAcc;
        impWith?: SplitAcc;
      }
    >();

    let split: 'exp' | 'imp' | null = null;
    for (const r of t4.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Explicit\s+Data/i.test(raw)) {
        split = 'exp';
        continue;
      }
      if (/^Implicit\s+Data/i.test(raw)) {
        split = 'imp';
        continue;
      }
      if (!split || isRefRow(raw)) continue;

      const vals = r.slice(1, 9).map((c) => firstNum(c));
      if (vals.some((v) => v === undefined)) continue;
      const [ea0, is0, da0, eg0, ea1, is1, da1, eg1] = vals as number[];

      const noP: SplitAcc = {
        ea: ea0,
        is: is0,
        da: da0,
        eg: eg0,
        mean: (ea0 + is0 + da0 + eg0) / 4,
      };
      const withP: SplitAcc = {
        ea: ea1,
        is: is1,
        da: da1,
        eg: eg1,
        mean: (ea1 + is1 + da1 + eg1) / 4,
      };

      const rec = byModel.get(raw) ?? {};
      if (split === 'exp') {
        rec.expNo = noP;
        rec.expWith = withP;
      } else {
        rec.impNo = noP;
        rec.impWith = withP;
      }
      byModel.set(raw, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, rec] of byModel) {
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const settings: [string, SplitAcc | undefined, SplitAcc | undefined][] = [
        ['Without persona', rec.expNo, rec.impNo],
        ['With persona', rec.expWith, rec.impWith],
      ];
      for (const [setting, exp, imp] of settings) {
        if (!exp || !imp) continue;
        rows.push({
          model,
          setting,
          score: round((exp.mean + imp.mean) / 2, 2),
          metrics: {
            explicitMean: round(exp.mean, 2),
            implicitMean: round(imp.mean, 2),
            ea: round((exp.ea + imp.ea) / 2, 2),
            is: round((exp.is + imp.is) / 2, 2),
            da: round((exp.da + imp.da) / 2, 2),
            eg: round((exp.eg + imp.eg) / 2, 2),
          },
        });
      }
    }

    if (rows.length < 8) throw new Error(`childeval: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
