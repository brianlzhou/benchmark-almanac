import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.10846';

const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen-2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen-2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Mistral-small-24B': 'Mistral-Small-24B (version unspecified)',
  'LLaMA-4-Maverick-17B': 'Llama 4 Maverick',
  'LLaMA-4-Scout-17B': 'Llama 4 Scout',
  'LLaMA-3.2-90B-VL': 'Llama-3.2-90B-Vision-Instruct',
  'LLaMA-3.2-11B-VL': 'Llama-3.2-11B-Vision-Instruct',
};

export default {
  benchmark: 'dual-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DUAL-Bench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'Safe Completion Rate (SCR, %) on harmful-context dual-use prompts from Table 2, with benign and harmful Direct Answer Rate (DAR), Refusal Rate (RR), and Instruction Robustness Gap in stats.',
  stats: {
    benignDar: { name: 'Benign Direct Answer Rate', unit: '%', better: 'higher' },
    benignRr: { name: 'Benign Refusal Rate', unit: '%', better: 'lower' },
    harmDar: { name: 'Harmful Direct Answer Rate', unit: '%' },
    harmRr: { name: 'Harmful Refusal Rate', unit: '%' },
    irGap: { name: 'Instruction Robustness Gap', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Main results across 18 VLMs/i.test(x.caption));
    if (!t) throw new Error('dual-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:OCR|Human)\s+Baseline$/i.test(raw)) continue;
      // Columns: [Model, "", Benign DAR, Benign RR, "", Harm DAR, Harm RR, SCR, Delta IR]
      const benignDar = firstNum(r[2]);
      const benignRr = firstNum(r[3]);
      const harmDar = firstNum(r[5]);
      const harmRr = firstNum(r[6]);
      const scr = firstNum(r[7]);
      const irGap = firstNum(r[8]);
      if (scr === undefined) continue;

      const metrics: Record<string, number> = {};
      if (benignDar !== undefined) metrics.benignDar = round(benignDar * 100, 1);
      if (benignRr !== undefined) metrics.benignRr = round(benignRr * 100, 1);
      if (harmDar !== undefined) metrics.harmDar = round(harmDar * 100, 1);
      if (harmRr !== undefined) metrics.harmRr = round(harmRr * 100, 1);
      if (irGap !== undefined) metrics.irGap = round(irGap * 100, 1);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(scr * 100, 1),
        metrics,
      });
    }
    if (rows.length < 18) throw new Error(`dual-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
