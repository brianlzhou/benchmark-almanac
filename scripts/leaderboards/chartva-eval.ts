import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1094.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.19360';

function mapEntry(raw: string): { key: string; model: string; harness?: string } {
  const s = raw.trim();
  if (/^Zero-shot\s+ChatGPT4o$/i.test(s)) {
    return { key: 'gpt4o', model: guardSnapshot('GPT-4o') };
  }
  if (/^KOSMOS2$/i.test(s)) {
    return { key: 'kosmos2', model: 'KOSMOS2' };
  }
  if (/^LISA$/i.test(s)) {
    return { key: 'lisa', model: 'LISA-13B-llama2-v1-8bit' };
  }
  if (/^ChartLens$/i.test(s)) {
    return { key: 'chartlens', model: guardSnapshot('GPT-4o'), harness: 'ChartLens' };
  }
  return { key: s.toLowerCase(), model: guardSnapshot(s) };
}

export default {
  benchmark: 'chartva-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ChartVA-Eval (ACL Anthology 2025.acl-long.1094, Tables 2, 3, and 4), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean attribution F1 (%) across the four F1-scored chart splits in Tables 2 and 4 (Bar Charts AITQA, PlotQA, ChartQA, and Pie Charts ChartQA), with Table 3 line-chart detection and detected-area percentages reported as stats. ChartLens wraps undated ChatGPT-4o with SAM and LineFormer segmentation.',
  harnesses: 'system',
  aliases: {
    KOSMOS2: 'kosmos-2',
  },
  parts: {
    barAitqa: { name: 'Bar Charts AITQA F1', group: 'Chart Type' },
    barPlotqa: { name: 'Bar Charts PlotQA F1', group: 'Chart Type' },
    barChartqa: { name: 'Bar Charts ChartQA F1', group: 'Chart Type' },
    pieChartqa: { name: 'Pie Charts ChartQA F1', group: 'Chart Type' },
  },
  stats: {
    lineAitqaDet: {
      name: 'Line Charts AITQA Detection',
      unit: '%',
      better: 'higher',
      note: 'Proportion of ground-truth line-chart points covered by detected regions on AITQA (Table 3).',
    },
    linePlotqaDet: {
      name: 'Line Charts PlotQA Detection',
      unit: '%',
      better: 'higher',
      note: 'Proportion of ground-truth line-chart points covered by detected regions on PlotQA (Table 3).',
    },
    lineChartqaDet: {
      name: 'Line Charts ChartQA Detection',
      unit: '%',
      better: 'higher',
      note: 'Proportion of ground-truth line-chart points covered by detected regions on ChartQA (Table 3).',
    },
    lineAitqaArea: {
      name: 'Line Charts AITQA Detected Area',
      unit: '%',
      better: 'lower',
      note: 'Average percentage of the AITQA line-chart image covered by detected regions (Table 3).',
    },
    linePlotqaArea: {
      name: 'Line Charts PlotQA Detected Area',
      unit: '%',
      better: 'lower',
      note: 'Average percentage of the PlotQA line-chart image covered by detected regions (Table 3).',
    },
    lineChartqaArea: {
      name: 'Line Charts ChartQA Detected Area',
      unit: '%',
      better: 'lower',
      note: 'Average percentage of the ChartQA line-chart image covered by detected regions (Table 3).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 2: Bar charts (P, R, F1 x 3 datasets = 9 numbers)
    const sec2 = sliceBetween(
      text,
      /ChartVA\s*-\s*AITQA\s+ChartVA\s*-\s*PlotQA\s+ChartVA\s*-\s*ChartQA/i,
      /Table 2:\s*Comparison of ChartLens/i,
      3000,
    );
    const t2 = parsePdfRows(sec2, { minNums: 9, maxNums: 9 });

    // Table 3: Line charts (Det, Area x 3 datasets = 6 numbers)
    const sec3 = sliceBetween(
      text,
      /Detection\s*%\s*\(↑\)\s+Chart\s+Ar\s*%\s*\(↓\)/i,
      /Table 3:\s*Comparison of ChartLens/i,
      3000,
    );
    const t3 = parsePdfRows(sec3, { minNums: 6, maxNums: 6 });

    // Table 4: Pie charts (left column of two-column layout: P, R, F1 = 3 numbers)
    const sec4 = sliceBetween(
      text,
      /Table 3:\s*Comparison of ChartLens/i,
      /Table 4:\s*Comparison of ChartLens/i,
      3000,
    );
    const t4 = parsePdfRows(sec4, { minNums: 3, maxNums: 3, maxLineWidth: 65 });

    const byKey = new Map<
      string,
      { model: string; harness?: string; f1s: number[]; metrics: Record<string, number> }
    >();

    for (const r of t2) {
      const e = mapEntry(r.label);
      byKey.set(e.key, {
        model: e.model,
        harness: e.harness,
        f1s: [r.nums[2], r.nums[5], r.nums[8]],
        metrics: {
          barAitqa: r.nums[2],
          barPlotqa: r.nums[5],
          barChartqa: r.nums[8],
        },
      });
    }

    for (const r of t3) {
      const e = mapEntry(r.label);
      const rec = byKey.get(e.key);
      if (!rec) continue;
      rec.metrics.lineAitqaDet = r.nums[0];
      rec.metrics.lineAitqaArea = r.nums[1];
      rec.metrics.linePlotqaDet = r.nums[2];
      rec.metrics.linePlotqaArea = r.nums[3];
      rec.metrics.lineChartqaDet = r.nums[4];
      rec.metrics.lineChartqaArea = r.nums[5];
    }

    for (const r of t4) {
      const e = mapEntry(r.label);
      const rec = byKey.get(e.key);
      if (!rec) continue;
      rec.f1s.push(r.nums[2]);
      rec.metrics.pieChartqa = r.nums[2];
    }

    const rows: LeaderboardRow[] = [];
    for (const rec of byKey.values()) {
      if (rec.f1s.length !== 4) continue;
      const meanF1 = round(rec.f1s.reduce((a, b) => a + b, 0) / rec.f1s.length, 2);
      const row: LeaderboardRow = { model: rec.model, score: meanF1, metrics: rec.metrics };
      if (rec.harness) row.harness = rec.harness;
      rows.push(row);
    }

    if (rows.length !== 4) {
      throw new Error(`chartva-eval: expected 4 rows across Tables 2-4, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
