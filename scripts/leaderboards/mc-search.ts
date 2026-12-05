// MC-Search (arXiv:2603.00873, ICLR 2026 Oral): agentic multimodal retrieval-augmented generation with
// structured long reasoning chains across 3,333 examples and five reasoning topologies. Reads Table 3
// from arXiv HTML and computes the sample-weighted answer F1 across all five topologies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2603.00873';

// Exact sample counts per topology from Table 2 of arXiv:2603.00873 (sum = 3,333)
const TOPOLOGIES: { match: RegExp; key: string; weight: number }[] = [
  { match: /Image-Initiated Chain/i, key: 'imageInitiated', weight: 1306 },
  { match: /Multi-Images Fork/i, key: 'multiImagesFork', weight: 233 },
  { match: /Text-Initiated Chain/i, key: 'textInitiated', weight: 169 },
  { match: /Parallel Image-Text Fork/i, key: 'parallelFork', weight: 680 },
  { match: /Text-Only Chain/i, key: 'textOnly', weight: 945 },
];
const TOTAL_WEIGHT = 3333;

const board: Leaderboard = {
  benchmark: 'mc-search',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.00873',
  feed: `${FEED} (Table 3 Agentic MM-RAG across 5 reasoning topologies)`,
  terms: PAPER_TERMS,
  headline: 'Sample-weighted mean answer F1 (%) across all five reasoning topologies in Table 3 (3,333 examples total).',
  aliases: {
    'GPT-4o-Mini': 'gpt-4o-mini',
    'Gemini-2.5-Flash': 'gemini-2-5-flash-sep-2025',
    'Gemini-2.5-Pro': 'gemini-2-5-pro-jun-2025',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  parts: {
    imageInitiated: { name: 'Image-Initiated Chain F1', unit: '%', better: 'higher' },
    multiImagesFork: { name: 'Multi-Images Fork F1', unit: '%', better: 'higher' },
    textInitiated: { name: 'Text-Initiated Chain F1', unit: '%', better: 'higher' },
    parallelFork: { name: 'Parallel Image-Text Fork F1', unit: '%', better: 'higher' },
    textOnly: { name: 'Text-Only Chain F1', unit: '%', better: 'higher' },
  },
  stats: {
    hps: { name: 'Hit-per-Step (HPS)', unit: '%', better: 'higher' },
    rd: { name: 'Rollout Deviation (RD)', unit: 'score', better: 'lower' },
    llmJudge: { name: 'LLM-Judge score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const main = tbls.find(
      (g) => g.length >= 40 && g[0]?.[3] === 'Answer Accuracy' && g[0]?.[6] === 'Chain Alignment',
    );
    if (!main) throw new Error('MC-Search Table 3 not found');

    const dataRows = main.slice(2);
    // Table 3 has 5 topology blocks of 8 rows each (40 data rows)
    if (dataRows.length < 40) throw new Error(`MC-Search Table 3 expected 40 data rows, got ${dataRows.length}`);

    type Acc = {
      model: string;
      setting?: string;
      open: boolean;
      f1Sum: number;
      hpsSum: number;
      rdSum: number;
      ljSum: number;
      weightSum: number;
      metrics: Record<string, number>;
    };
    const byEntry = new Map<string, Acc>();

    for (let block = 0; block < 5; block++) {
      const slice = dataRows.slice(block * 8, block * 8 + 8);
      const topoLabel = slice.map((r) => r[0]).find((s) => s?.trim()) ?? '';
      const topo = TOPOLOGIES.find((t) => t.match.test(topoLabel)) ?? TOPOLOGIES[block];

      let lastBaseModel = '';
      for (const r of slice) {
        const rawModel = r[2]?.trim();
        if (!rawModel) continue;

        let model = rawModel;
        let setting: string | undefined;
        if (/^\+\s*Search-Align$/i.test(rawModel)) {
          model = lastBaseModel;
          setting = 'Search-Align';
        } else {
          lastBaseModel = rawModel;
        }

        const isOpen = /InternVL|Qwen/i.test(model);
        const f1 = numberCell(r[3]);
        const lj = numberCell(r[5]);
        const hps = numberCell(r[6]);
        const rd = numberCell(r[7]);

        const key = `${model}|${setting ?? ''}`;
        const acc = byEntry.get(key) ?? {
          model,
          setting,
          open: isOpen,
          f1Sum: 0,
          hpsSum: 0,
          rdSum: 0,
          ljSum: 0,
          weightSum: 0,
          metrics: {},
        };
        acc.f1Sum += f1 * topo.weight;
        acc.hpsSum += hps * topo.weight;
        acc.rdSum += rd * topo.weight;
        acc.ljSum += lj * topo.weight;
        acc.weightSum += topo.weight;
        acc.metrics[topo.key] = f1;
        byEntry.set(key, acc);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const acc of byEntry.values()) {
      if (acc.weightSum !== TOTAL_WEIGHT) continue;
      rows.push({
        model: acc.model,
        ...(acc.setting ? { setting: acc.setting } : {}),
        open: acc.open,
        score: Math.round((acc.f1Sum / TOTAL_WEIGHT) * 100) / 100,
        metrics: {
          ...acc.metrics,
          hps: Math.round((acc.hpsSum / TOTAL_WEIGHT) * 100) / 100,
          rd: Math.round((acc.rdSum / TOTAL_WEIGHT) * 100) / 100,
          llmJudge: Math.round((acc.ljSum / TOTAL_WEIGHT) * 100) / 100,
        },
      });
    }
    if (rows.length < 8) throw new Error(`MC-Search parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
