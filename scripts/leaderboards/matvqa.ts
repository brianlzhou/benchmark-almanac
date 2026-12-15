import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1181.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-Flash-2.0': 'Gemini 2.0 Flash',
  'Mistral-small-3.2-24b-instruct': 'Mistral-Small-3.2-24B-Instruct',
  'Qwen-2.5-VL-72b-Instruct': 'Qwen2.5-VL-72B-Instruct',
  'Qwen3-VL-32b-Instruct': 'Qwen3-VL-32B-Instruct',
  'Llama-3.2-90b-Vision-Instruct': 'Llama-3.2-90B-Vision-Instruct',
  'Qwen-2.5-VL-7b-Instruct': 'Qwen2.5-VL-7B-Instruct',
  'Qwen3-VL-8b-Instruct': 'Qwen3-VL-8B-Instruct',
  'Pixtral-12b': 'Pixtral-12B',
  'Llama-3.2-11b-vision-instruct': 'Llama-3.2-11B-Vision-Instruct',
};

const board: Leaderboard = {
  benchmark: 'matvqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.18319',
  feed: FEED,
  terms: 'Table 2 from the MatVQA ACL 2026 Findings paper (2026.findings-acl.1181, ACL Anthology, CC BY 4.0).',
  headline: 'Overall multiple-choice accuracy (%) across 1,672 materials-science visual reasoning questions in Table 2, with Causal, Hypothetical, Quantitative, and Comparative task accuracies in parts.',
  aliases: {
    'Mistral-Small-3.2-24B-Instruct': 'mistral-small-3-2',
  },
  parts: {
    causal: { name: 'Causal (Caus)', group: 'Task', unit: '%' },
    hypothetical: { name: 'Hypothetical (Hypo)', group: 'Task', unit: '%' },
    quantitative: { name: 'Quantitative (Quan)', group: 'Task', unit: '%' },
    comparative: { name: 'Comparative (Comp)', group: 'Task', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Category\s+Model\s+Overall\s+Caus\s+Hypo\s+Quan\s+Comp/,
      /lag behind the 8B/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Reasoning|Large|Small|Models|Material-|FT\s+Models)\s+)?([A-Za-z0-9][A-Za-z0-9.\-]+)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: Number(m[2]),
        metrics: {
          causal: Number(m[3]),
          hypothetical: Number(m[4]),
          quantitative: Number(m[5]),
          comparative: Number(m[6]),
        },
      });
    }
    if (rows.length !== 19) throw new Error(`matvqa: expected 19 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
