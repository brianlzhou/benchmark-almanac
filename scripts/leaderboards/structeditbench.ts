import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxSpanTables,
} from '../lib/boards/pb2-ax11-tables.ts';

// StructEditBench (arXiv:2510.05091, ICLR 2026)
// Table 1 (rendered via ltx_tabular span table): Quantitative comparison of
// 15 image generation/editing models on StructEditBench across 6 structured
// visual domains (Math, Chart, Graph, Puzzle, Science, Table) and Overall,
// reporting Accuracy (%) via GPT-5 StructScore and PSNR against ground truth.
//
// Model checkpoint mapping verified from Section 5.1 & References:
//   Nano Banana -> Google (2025) Nano banana -> Gemini 2.5 Flash Image Preview (nano-banana)
//   GPT-Image -> OpenAI (2025b) OpenAI GPT-image-1 -> GPT-Image-1
//   Seedream 4.0 -> Seedream et al. (2025, arXiv:2509.20427) -> Seedream 4.0
//   Nano Banana 2.0 -> no citation or API snapshot in v2 (Mar 2026); ambiguous between Pro and 2.0 -> guarded
//   Bagel / Bagel-Think -> Deng et al. (2025, arXiv:2505.14683) BAGEL Direct vs Think inference modes
//   Step1X-Edit -> Liu et al. (2025, arXiv:2504.17761) -> Step1X-Edit
//   FLUX.1 Kontext -> listed under Open-source baselines (Sec 5.1) and base model is FLUX.1 Kontext [dev]
//   Qwen-Edit -> undated (Aug 2025 vs 2509) -> guarded
//   Ours -> authors' fine-tuned FLUX.1 Kontext [dev] + Qwen2.5-VL-7B model -> isolated in others

const ARXIV_ID = '2510.05091';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

interface ModelResolution {
  model: string;
  setting?: string;
}

const MODEL_MAP: Record<string, ModelResolution> = {
  'Nano Banana': { model: 'Gemini 2.5 Flash Image Preview (nano-banana)' },
  'GPT-Image': { model: 'GPT-Image-1' },
  'Seedream 4.0': { model: 'Seedream 4.0' },
  'Nano Banana 2.0': { model: 'Nano Banana 2.0 (snapshot unspecified)' },
  'UniWorld-V1': { model: 'UniWorld-V1' },
  DiMOO: { model: 'DiMOO' },
  OmniGen2: { model: 'OmniGen2' },
  'Ovis-U1': { model: 'Ovis-U1' },
  'HiDream-E1.1': { model: 'HiDream-E1.1' },
  Bagel: { model: 'BAGEL', setting: 'Direct' },
  'Bagel-Think': { model: 'BAGEL', setting: 'Think' },
  'Step1X-Edit': { model: 'Step1X-Edit' },
  'FLUX.1 Kontext': { model: 'FLUX.1 Kontext [dev]' },
  'Qwen-Edit': { model: 'Qwen-Image-Edit (snapshot unspecified)' },
  Ours: { model: 'Ours (StructEditBench)' },
};

export default {
  benchmark: 'structeditbench',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Overall editing Accuracy (%) on StructEditBench (Table 1) scored by GPT-5 StructScore across six structured visual domains: Math, Chart, Graph, Puzzle, Science, and Table.',
  terms: 'Published under CC BY 4.0 (arXiv:2510.05091).',
  parts: {
    mathPsnr: { name: 'Math PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    chartPsnr: { name: 'Chart PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    graphPsnr: { name: 'Graph PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    puzzlePsnr: { name: 'Puzzle PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    sciencePsnr: { name: 'Science PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    tablePsnr: { name: 'Table PSNR (dB)', group: 'Peak signal-to-noise ratio', unit: 'score', better: 'higher' },
    math: { name: 'Math', unit: '%' },
    chart: { name: 'Chart', unit: '%' },
    graph: { name: 'Graph', unit: '%' },
    puzzle: { name: 'Puzzle', unit: '%' },
    science: { name: 'Science', unit: '%' },
    table: { name: 'Table', unit: '%' },
  },
  stats: {
    psnr: {
      name: 'Overall PSNR',
      unit: 'score',
      better: 'higher',
      note: 'Peak signal-to-noise ratio (dB) against the ground-truth target image.',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const table = tables.find(
      (t) =>
        /Table\s*1\b/i.test(t.caption) &&
        /StructEditBench/i.test(t.caption) &&
        !/charts only/i.test(t.caption),
    );
    if (!table) throw new Error('structeditbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];

    for (const r of table.rows) {
      if (r.length < 15) continue;
      const rawName = cleanLtxCell(r[0] ?? '');
      if (!rawName || /^Model$/i.test(rawName)) continue;

      const math = firstNum(r[1]);
      const chart = firstNum(r[3]);
      const graph = firstNum(r[5]);
      const puzzle = firstNum(r[7]);
      const science = firstNum(r[9]);
      const tableAcc = firstNum(r[11]);
      const overallAcc = firstNum(r[13]);
      const overallPsnr = firstNum(r[14]);

      if (overallAcc === undefined) continue;

      const mapped = MODEL_MAP[rawName] ?? { model: rawName };
      const metrics: Record<string, number> = {};
      if (math !== undefined) metrics.math = math;
      if (chart !== undefined) metrics.chart = chart;
      if (graph !== undefined) metrics.graph = graph;
      if (puzzle !== undefined) metrics.puzzle = puzzle;
      if (science !== undefined) metrics.science = science;
      if (tableAcc !== undefined) metrics.table = tableAcc;
      if (overallPsnr !== undefined) metrics.psnr = overallPsnr;
      const domains = ['math', 'chart', 'graph', 'puzzle', 'science', 'table'];
      for (const [i, key] of domains.entries()) {
        const psnr = firstNum(r[2 + 2 * i]);
        if (psnr !== undefined) metrics[key + 'Psnr'] = psnr;
      }

      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: overallAcc,
        metrics,
      });
    }

    if (rows.length < 14) {
      throw new Error(
        `structeditbench: expected 15 rows from Table 1, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
