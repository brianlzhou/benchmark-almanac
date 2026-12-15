import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.16125';

// Exact model checkpoints listed in paper Table 4.
const MODEL_MAP: Record<string, string> = {
  'GME-2B': 'gme-Qwen2-VL-2B-Instruct',
  'GME-7B': 'gme-Qwen2-VL-7B-Instruct',
  'RzenEmbed-7B': 'RzenEmbed-7B-V2',
  'Ops-embedding': 'Ops-MM-Embedding-v1-7B',
  'MMRet-MLLM': 'BGE-VL-MLLM-S1',
  'VLM2Vec-2B': 'VLM2Vec-V2.0',
  'UniME-2B': 'UniME-V2-Qwen2VL-2B',
  'UniME-7B': 'UniME-V2-Qwen2VL-7B',
  'mmE5': 'mmE5-mllama-11b-instruct',
};

const PART_KEYS = [
  'color', 'material', 'shape', 'texture',
  'add', 'remove', 'replace', 'count',
  'spatial', 'action', 'view',
  'style', 'weather', 'time', 'complex',
] as const;

export default {
  benchmark: 'edir-image-retrieval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EDIR (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 3 and 5.`,
  headline: 'EDIR Recall@1 (%) across 5,000 fine-grained composed image retrieval queries spanning 15 modification subcategories from Table 3, with Recall@3 from Table 5 in stats.',
  parts: {
    color: { name: 'Color', group: 'Attribute' },
    material: { name: 'Material', group: 'Attribute' },
    shape: { name: 'Shape', group: 'Attribute' },
    texture: { name: 'Texture', group: 'Attribute' },
    add: { name: 'Add', group: 'Object' },
    remove: { name: 'Remove', group: 'Object' },
    replace: { name: 'Replace', group: 'Object' },
    count: { name: 'Count', group: 'Object' },
    spatial: { name: 'Spatial', group: 'Relationship' },
    action: { name: 'Action', group: 'Relationship' },
    view: { name: 'View', group: 'Relationship' },
    style: { name: 'Style', group: 'Style' },
    weather: { name: 'Weather', group: 'Style' },
    time: { name: 'Time', group: 'Style' },
    complex: { name: 'Complex', group: 'Complex' },
  },
  stats: {
    recallAt3: { name: 'Recall@3', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Recall@1/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /Recall@3/i.test(x.caption));
    if (!t3) throw new Error('edir-image-retrieval: Table 3 not found');

    const r3Map = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const tot = firstNum(r[1]);
        if (raw && !isRefRow(raw) && !/Models$/i.test(raw) && tot !== undefined) r3Map.set(raw, round(tot, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const total = firstNum(r[1]);
      if (total === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 1);
      }
      const r3 = r3Map.get(raw);
      if (r3 !== undefined) metrics.recallAt3 = r3;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(total, 1),
        metrics,
      });
    }
    if (rows.length < 14) throw new Error(`edir-image-retrieval: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
