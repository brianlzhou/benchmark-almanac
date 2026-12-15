import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.2.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.naacl-long.2/';

export default {
  benchmark: 'distributional-alignment-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Distributional Alignment Benchmark (ACL Anthology 2025.naacl-long.2, Table 4), licensed under CC BY 4.0.',
  parts: {
    seqDist: { name: 'Sequential Sampling Distance (Seq)', group: 'Elicitation', unit: 'score', better: 'lower' },
    logpDist: { name: 'Log-Probability Distance (Log-p)', group: 'Elicitation', unit: 'score', better: 'lower' },
    tsLogpDist: { name: 'Temp-Scaled Log-p Distance (TS-Log-p)', group: 'Elicitation', unit: 'score', better: 'lower' },
  },
  headline:
    'Mean total variation distance (lower is better) under verbalized elicitation (V) on the GlobalOpinionQA distributional alignment benchmark in Table 4 of ACL Anthology 2025.naacl-long.2, with Sequential (Seq), Log-p, and Temperature-Scaled Log-p elicitation methods in parts. Uniform, Majority Vote, and Discretization Error baselines are excluded, and GPT-4 (0613) and GPT-3.5-Turbo (0125) match the exact snapshots documented in Appendix A.7.',
  aliases: {
    'Claude 3 Opus': 'claude-3-opus',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Llama 3 70B': 'llama-3-70b',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'GPT-3.5-Turbo (0125)': 'gpt-3-5-turbo-jan-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /balize and sequence in all 5 models \(Tab\. 5\)/i,
      /Table 4:\s*Distributional Alignment Task/i,
      3000,
    );
    const byModel = new Map<string, { v?: number; seq?: number; logp?: number; tsLogp?: number }>();
    const rowRe =
      /(Anthropic Opus|Anthropic Haiku|Llama 3 70B|GPT-4|GPT-3\.5)\s+\((V|Seq|Log-p|TS-Log-p)\)\s+(0\.\d+)\s*±\s*0\.\d+/g;
    let m: RegExpExecArray | null;
    while ((m = rowRe.exec(sec)) !== null) {
      let model = cleanCell(m[1]);
      if (model === 'Anthropic Opus') model = 'Claude 3 Opus';
      else if (model === 'Anthropic Haiku') model = 'Claude 3 Haiku';
      else if (model === 'GPT-4') model = 'GPT-4 (0613)';
      else if (model === 'GPT-3.5') model = 'GPT-3.5-Turbo (0125)';
      const method = m[2];
      const val = Number(m[3]);
      const rec = byModel.get(model) ?? {};
      if (method === 'V') rec.v = val;
      else if (method === 'Seq') rec.seq = val;
      else if (method === 'Log-p') rec.logp = val;
      else if (method === 'TS-Log-p') rec.tsLogp = val;
      byModel.set(model, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.v === undefined) continue;
      const metrics: Record<string, number> = {};
      if (rec.seq !== undefined) metrics.seqDist = rec.seq;
      if (rec.logp !== undefined) metrics.logpDist = rec.logp;
      if (rec.tsLogp !== undefined) metrics.tsLogpDist = rec.tsLogp;
      rows.push({ model, score: rec.v, ...(Object.keys(metrics).length > 0 ? { metrics } : {}) });
    }
    if (rows.length !== 5) throw new Error(`distributional-alignment-benchmark: expected 5 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
