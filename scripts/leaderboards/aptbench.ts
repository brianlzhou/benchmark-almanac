import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCell, firstNum, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.24397';

// Tables 2 and 3 explicitly state: "All models listed are base models."
// Map every row strictly to its pre-trained base checkpoint so none credit instruct/post-trained models.
const BASE_MODEL_MAP: Record<string, string> = {
  'Qwen3-1.7B': 'Qwen3-1.7B-Base',
  'Qwen3-4B': 'Qwen3-4B-Base',
  'Qwen3-8B': 'Qwen3-8B-Base',
  'Llama3.2-3B': 'Llama-3.2-3B-Base',
  'SmolLM-3B': 'SmolLM3-3B-Base',
  'Qwen3-30BA3B': 'Qwen3-30B-A3B-Base',
  'Seed-OSS-36B': 'Seed-OSS-36B-Base',
  'Gemma3-27B': 'gemma-3-27b-pt',
  'Llama4-Scout-109BA17B': 'Llama-4-Scout-17B-16E-Base',
  'GLM4.5-Air-106BA12B': 'GLM-4.5-Air-Base',
  'GLM4.5-355BA32B': 'GLM-4.5-Base',
  'DeepSeek-V3-671BA37B': 'DeepSeek-V3-Base',
  'DeepSeek-V3.1-671BA37B': 'DeepSeek-V3.1-Base',
  'Kimi K2-1TA32B': 'Kimi K2 Base',
};

function parseOuterRows(figHtml: string): string[][] {
  const flat = figHtml.replace(
    /<table\b[^>]*class="[^"]*\bltx_tabular\b[^"]*"[^>]*>(?![\s\S]*ltx_tbody)[\s\S]*?<\/table>/gi,
    (inner) => cleanLtxCell(inner),
  );
  const rows: string[][] = [];
  for (const tr of flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanLtxCell(c[1]));
    if (cells.length >= 6) rows.push(cells);
  }
  return rows;
}

export default {
  benchmark: 'aptbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from APTBench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'Unweighted mean of APTBench-SWE (Table 2) and APTBench-DR (Table 3) average scores (%) for pre-trained base models, with domain averages in parts.',
  parts: {
    swe: { name: 'APTBench-SWE Average', group: 'Domain' },
    deepResearch: { name: 'APTBench-DR Average', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)].map((m) => m[1]);
    const capOf = (f: string) => {
      const cm = f.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      return cm ? cleanLtxCell(cm[1]) : '';
    };
    const figSwe = figs.find((f) => /Table 2:/i.test(capOf(f)) && /APTBench-SWE/i.test(capOf(f)));
    const figDr = figs.find((f) => /Table 3:/i.test(capOf(f)) && /APTBench-DR/i.test(capOf(f)));
    if (!figSwe || !figDr) throw new Error('aptbench: Table 2 or Table 3 not found');

    const sweMap = new Map<string, number>();
    for (const r of parseOuterRows(figSwe)) {
      const name = r[0];
      const avg = firstNum(r[r.length - 1]);
      if (name && avg !== undefined && BASE_MODEL_MAP[name]) sweMap.set(name, round(avg, 2));
    }

    const drMap = new Map<string, number>();
    for (const r of parseOuterRows(figDr)) {
      const name = r[0];
      const avg = firstNum(r[r.length - 1]);
      if (name && avg !== undefined && BASE_MODEL_MAP[name]) drMap.set(name, round(avg, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, swe] of sweMap) {
      const dr = drMap.get(raw);
      if (dr === undefined) continue;
      rows.push({
        model: BASE_MODEL_MAP[raw],
        score: round((swe + dr) / 2, 2),
        metrics: { swe, deepResearch: dr },
      });
    }
    if (rows.length < 12) throw new Error(`aptbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
