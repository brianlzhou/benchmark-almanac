import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.12750';

// Section 4 explicitly identifies Pixtral 12B, Aria, and Gemma 3 (4B, 12B, 27B).
// Other models omit version, variant, or size details and remain guarded.
const MODEL_MAP: Record<string, string> = {
  'Gemini 2.5': 'Gemini 2.5',
  'GPT-4o': 'GPT-4o',
  'GPT-4o mini': 'GPT-4o-mini',
  Aria: 'Aria',
  'Aya Vision': 'Aya Vision (size unspecified)',
  'Kimi-VL': 'Kimi-VL (variant unspecified)',
  Phi4: 'Phi-4 (variant unspecified)',
  Pixtral: 'Pixtral 12B',
  'InstructBLIP-Vicuna': 'InstructBLIP-Vicuna (size unspecified)',
  LLaVA: 'LLaVA (version unspecified)',
  'LLaVA-NeXT': 'LLaVA-NeXT (version unspecified)',
  'Gemma 3 27B': 'Gemma 3 27B',
  'Gemma 3 12B': 'Gemma 3 12B',
  'Gemma 3 4B': 'Gemma 3 4B',
};

const DIM_KEYS = [
  'instanceAttr',
  'instanceLoc',
  'instanceCount',
  'spatialRel',
  'instanceInteract',
  'instanceId',
  'visualReason',
] as const;

export default {
  benchmark: 'vqart-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VQArt-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Overall VQA accuracy (%, scaled from 0 to 1) across 14,463 art and cultural heritage questions in Table 2, with all seven visual reasoning dimensions in parts.',
  parts: {
    instanceAttr: { name: 'Instance Attribute', group: 'Reasoning Dimension' },
    instanceLoc: { name: 'Instance Localization', group: 'Reasoning Dimension' },
    instanceCount: { name: 'Instance Counting', group: 'Reasoning Dimension' },
    spatialRel: { name: 'Spatial Relation', group: 'Reasoning Dimension' },
    instanceInteract: { name: 'Instance Interaction', group: 'Reasoning Dimension' },
    instanceId: { name: 'Instance Identity', group: 'Reasoning Dimension' },
    visualReason: { name: 'Visual-Inspired Reasoning', group: 'Reasoning Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*2\b/i.test(x.caption) && /VQArt-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('vqart-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const overall = firstNum(r[9]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < DIM_KEYS.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[DIM_KEYS[i]] = round(v * 100, 1);
      }

      // The Open Source rowspan ends at InstructBLIP. The evaluation
      // paragraph in §4 separately names both LLaVA models as open.
      const group = r[0]?.trim();
      const open = group === 'Open Source' || raw === 'LLaVA' || raw === 'LLaVA-NeXT' ? true :
        group === 'Closed Source' ? false : undefined;
      const size = raw.match(/^Gemma 3 (4|12|27)B$/);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
        score: round(overall * 100, 1),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`vqart-bench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
