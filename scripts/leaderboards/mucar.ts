import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.760.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.17046';

export default {
  benchmark: 'mucar',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MUCAR (ACL Anthology 2025.emnlp-main.760, Table 2), licensed under CC BY 4.0.',
  parts: {
    without_confusing: { name: 'Without Confusing Options (Accq)', group: 'Setting', unit: '%', better: 'higher' },
    with_confusing: { name: 'With Confusing Options (Accq)', group: 'Setting', unit: '%', better: 'higher' },
    polysemy: { name: 'Polysemy (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    homonymy: { name: 'Homonymy (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    grammar: { name: 'Grammar (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    semantics: { name: 'Semantics (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    specialized: { name: 'Specialized (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    cultural: { name: 'Cultural (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    dual_ambiguity: { name: 'Dual-Ambiguity (Mean Accq)', group: 'Ambiguity Type', unit: '%', better: 'higher' },
  },
  stats: {
    pair_acc_without: { name: 'Pair-wise Accuracy Without Confusing (Accp)', unit: '%', better: 'higher' },
    pair_acc_with: { name: 'Pair-wise Accuracy With Confusing (Accp)', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean of overall query-wise accuracy (Accq, %) across the without-confusing-options and with-confusing-options panels of Table 2 in the MUCAR paper (ACL Anthology 2025.emnlp-main.760), with both setting totals, seven mean category scores, and pair-wise accuracies (Accp) in parts and stats. Undated GPT-4o, Gemini 2.0 Flash, Claude 3.5 Sonnet, and Kimi-VL checkpoints are guarded, and InternVL2.5-8B-MPO-AWQ (quantized) is kept separate.',
  aliases: {
    'GPT-4V': 'gpt-4v',
    'Llama-3.2-Vision-11B': 'llama-3-2-11b',
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
    'Idefics3-8B-Llama3': 'idefics3-8b-llama3',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2.5-8B-MPO': 'internvl2-5-8b-mpo',
    'LLaVA-v1.6-vicuna-7b': 'llava-v1-6-vicuna-7b',
    'LLaVA-v1.6-mistral-7b': 'llava-v1-6-mistral-7b',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'mPLUG-Owl3-7B-240728': 'mplug-owl3-7b',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const parseHalf = (sec: string): Map<string, number[]> => {
      const parsed = parsePdfRows(sec, {
        minNums: 16,
        maxNums: 16,
        skipRe: /^(?:Model|Accp|Polysemy|API-based|Open-source|Human)/i,
      });
      const map = new Map<string, number[]>();
      for (const r of parsed) {
        let label = cleanCell(r.label);
        if (/^Kimi-VL$/i.test(label)) label = 'Kimi-VL (variant unspecified)';
        else if (/^LLaVA-OneVision$/i.test(label)) label = 'LLaVA-OneVision-7B';
        map.set(guardSnapshot(label), r.nums);
      }
      return map;
    };
    const secA = sliceBetween(text, /\(a\)\s*Without confusing options/i, /\(b\)\s*With confusing options/i, 6000);
    const secB = sliceBetween(
      text,
      /\(b\)\s*With confusing options/i,
      /Table 2:\s*Results of MLLMs on MUCAR benchmark/i,
      6000,
    );
    const mapA = parseHalf(secA);
    const mapB = parseHalf(secB);

    const rows: LeaderboardRow[] = [];
    for (const [model, a] of mapA) {
      const b = mapB.get(model);
      if (!b) throw new Error(`mucar: missing with-confusing row for ${model}`);
      rows.push({
        model,
        score: round((a[15] + b[15]) / 2, 2),
        metrics: {
          without_confusing: a[15],
          with_confusing: b[15],
          polysemy: round((a[1] + b[1]) / 2, 2),
          homonymy: round((a[3] + b[3]) / 2, 2),
          grammar: round((a[5] + b[5]) / 2, 2),
          semantics: round((a[7] + b[7]) / 2, 2),
          specialized: round((a[9] + b[9]) / 2, 2),
          cultural: round((a[11] + b[11]) / 2, 2),
          dual_ambiguity: round((a[13] + b[13]) / 2, 2),
          pair_acc_without: a[14],
          pair_acc_with: b[14],
        },
      });
    }
    if (rows.length !== 19) throw new Error(`mucar: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
