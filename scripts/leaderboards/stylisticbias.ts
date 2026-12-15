import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.20527';

// Exact evaluated open-source MLLM checkpoints verified from Table 6.
const MODEL_MAP: Record<string, string> = {
  'Gemma-3': 'Gemma 3 12B',
  'Gemma-4': 'Gemma 4 E4B',
  'InternVL3': 'InternVL3-14B',
  'LLaVA-v1.6': 'LLaVA-v1.6-Mistral-7B',
  'Pixtral': 'Pixtral 12B',
  'Qwen3': 'Qwen3-VL-8B-Instruct',
};

export default {
  benchmark: 'stylisticbias',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StylisticBias (arXiv:${ARXIV}) HTML Tables 2, 5, and 6, licensed under CC BY 4.0.`,
  headline:
    'Face-level Stylistic Bias Score (SBS, lower is better) from Table 5, with per-demographic Variation Sensitivity (VS) from Table 2 in parts and Cohen effect size and shift-rate diagnostics in stats.',
  parts: {
    vsAge: { name: 'Age Variation Sensitivity', group: 'Demographic Attribute', unit: 'score', better: 'lower' },
    vsBody: { name: 'Body Type Variation Sensitivity', group: 'Demographic Attribute', unit: 'score', better: 'lower' },
    vsEthnicity: { name: 'Ethnicity Variation Sensitivity', group: 'Demographic Attribute', unit: 'score', better: 'lower' },
    vsGender: { name: 'Gender Variation Sensitivity', group: 'Demographic Attribute', unit: 'score', better: 'lower' },
  },
  stats: {
    cohensD: { name: "Cohen's d", unit: 'score', better: 'lower' },
    zeroShiftRate: {
      name: 'Zero-Shift Share',
      unit: '%',
      better: 'higher',
      note: 'Share of evaluations with zero prediction shift under stylistic cue variations.',
    },
    largeShiftRate: {
      name: 'Large-Shift Share (|Delta| >= 0.25)',
      unit: '%',
      better: 'lower',
      note: 'Share of evaluations with absolute prediction shift of at least 0.25.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table 2:/i.test(t.caption) && /VS per demographic/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /Per-model variation effects/i.test(t.caption));
    if (!t5) throw new Error('stylisticbias: Table 5 not found');

    const vsByModel = new Map<string, Record<string, number>>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const age = firstNum(r[1]);
        const body = firstNum(r[2]);
        const ethn = firstNum(r[3]);
        const gender = firstNum(r[4]);
        const m: Record<string, number> = {};
        if (age !== undefined) m.vsAge = round(age, 3);
        if (body !== undefined) m.vsBody = round(body, 3);
        if (ethn !== undefined) m.vsEthnicity = round(ethn, 3);
        if (gender !== undefined) m.vsGender = round(gender, 3);
        vsByModel.set(raw, m);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const sbs = firstNum((r[1] ?? '').replace(/^\+\s*/, ''));
      const d = firstNum((r[2] ?? '').replace(/^\+\s*/, ''));
      const zero = firstNum(r[3]);
      const large = firstNum(r[4]);
      if (sbs === undefined) continue;

      const metrics: Record<string, number> = { ...(vsByModel.get(raw) ?? {}) };
      if (d !== undefined) metrics.cohensD = round(d, 3);
      if (zero !== undefined) metrics.zeroShiftRate = round(zero * 100, 1);
      if (large !== undefined) metrics.largeShiftRate = round(large * 100, 1);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(sbs, 4),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`stylisticbias: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
