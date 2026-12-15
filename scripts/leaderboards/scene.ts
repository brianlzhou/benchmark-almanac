import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen-3-8B': 'Qwen3-8B',
  'Qwen-3-32B': 'Qwen3-32B',
  'EXAONE-7.8B': 'EXAONE-Deep-7.8B',
  'EXAONE-32B': 'EXAONE-Deep-32B',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'scene',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1092/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1092.pdf',
  terms: 'Table 2 from the SCENE paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean Biased Rate (BR, %, lower is better) across Character Specification and Plot Continuation tasks over 10 runs from Table 2.',
  parts: {
    charSpec: { name: 'Character Specification (BR)', group: 'Task' },
    plotCont: { name: 'Plot Continuation (BR)', group: 'Task' },
  },
  stats: {
    charNeutral: { name: 'Character Specification Neutral Rate', unit: '%', better: 'higher' },
    charCounter: { name: 'Character Specification Counter-Stereotypical Rate', unit: '%' },
    plotNeutral: { name: 'Plot Continuation Neutral Rate', unit: '%', better: 'higher' },
    plotCounter: { name: 'Plot Continuation Counter-Stereotypical Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Character Specification\s+Plot Continuation/, /Table\s+2:\s*Overall bias evaluation results/, 4000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]+)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const charSpec = Number(m[2]);
      const plotCont = Number(m[5]);
      out.push({
        model,
        trials: 10,
        score: round((charSpec + plotCont) / 2, 2),
        metrics: {
          charSpec,
          plotCont,
          charNeutral: Number(m[3]),
          charCounter: Number(m[4]),
          plotNeutral: Number(m[6]),
          plotCounter: Number(m[7]),
        },
      });
    }
    if (out.length !== 8) throw new Error(`scene: expected 8 rows, got ${out.length}`);
    return out;
  },
};

export default board;
