import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.17037';

const PART_KEYS = [
  'stateCondition',
  'structuralPhysical',
  'orientationDirection',
  'text',
  'quantityCount',
  'positionalRelational',
  'specificFeatures',
  'viewpointPerspective',
  'colorAppearance',
] as const;

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5 VL 72B Instruct': 'Qwen2.5-VL-72B-Instruct',
  'Pixtral Large 2411': 'Pixtral Large',
  'DALL·E 3': 'DALL-E 3',
  'Llama 3.2 90B Vision Instruct': 'Llama-3.2-90B-Vision-Instruct',
};

function cleanModel(raw: string): string {
  const stripped = raw.replace(/^[^:]+:\s*/, '').trim();
  return guardSnapshot(MODEL_MAP[stripped] ?? stripped);
}

export default {
  benchmark: 'amvicc',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AMVICC (arXiv:${ARXIV}, CC BY-SA 4.0) HTML Tables 1 to 4.`,
  headline: 'AMVICC pair accuracy (%) across nine elementary visual reasoning categories for vision-language models (Table 2) and image generation models (Table 4), with individual accuracy from Tables 1 and 3 in stats.',
  parts: {
    stateCondition: 'State and Condition',
    structuralPhysical: 'Structural and Physical',
    orientationDirection: 'Orientation and Direction',
    text: 'Text',
    quantityCount: 'Quantity and Count',
    positionalRelational: 'Positional and Relational',
    specificFeatures: 'Specific Features',
    viewpointPerspective: 'Viewpoint and Perspective',
    colorAppearance: 'Color and Appearance',
  },
  stats: {
    activeParams: { name: 'Active parameters', unit: 'billions', note: 'Section 2 specifies active parameters for Maverick and Scout.' },
    experts: { name: 'Experts', unit: 'count' },
    individualAcc: { name: 'Individual Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Individual VLM/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Pair VLM/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Individual Explicit/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /Pair Explicit/i.test(x.caption));
    if (!t2 || !t4) throw new Error('amvicc: Tables 2 and 4 not found');

    const indivMap = new Map<string, number>();
    for (const tb of [t1, t3]) {
      if (!tb) continue;
      for (const r of tb.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const avg = firstNum(r[11]);
        if (!raw || /Category Average/i.test(raw) || isRefRow(raw) || avg === undefined) continue;
        indivMap.set(cleanModel(raw), round(avg, 2));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const tb of [t2, t4]) {
      for (const r of tb.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || /Category Average/i.test(raw) || isRefRow(raw)) continue;
        const avg = firstNum(r[11]);
        if (avg === undefined) continue;
        const model = cleanModel(raw);
        const metrics: Record<string, number> = {};
        for (let i = 0; i < PART_KEYS.length; i++) {
          const v = firstNum(r[2 + i]);
          if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
        }
        // Tables 2 and 4 give billions. Section 2 distinguishes active size from total size.
        const size = r[1];
        const moe = size.match(/^(\d+)Bx(\d+)E$/);
        let params: number | undefined;
        if (moe) {
          metrics.activeParams = Number(moe[1]);
          metrics.experts = Number(moe[2]);
        } else if (/^\d+(?:\.\d+)?$/.test(size)) params = Number(size);
        else if (size !== '-') throw new Error('amvicc: unexpected parameter size ' + size);
        const ind = indivMap.get(model);
        if (ind !== undefined) metrics.individualAcc = ind;
        rows.push({
          model,
          ...(params !== undefined ? { params } : {}),
          score: round(avg, 2),
          metrics,
        });
      }
    }
    if (rows.length < 14) throw new Error(`amvicc: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
