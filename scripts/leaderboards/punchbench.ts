import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.49.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.11906';

const ROW_RE =
  /^\s*(LLaVA-OneVision|LLaVA|GLM-4V|Qwen2-VL-2B-Instruct|Qwen2-VL-7B-Instruct|Qwen2-VL-72B-Instruct|CogVLM2|InternVL2\.5|MiniCPM-o 2\.6|Aria|GPT-4V|GPT-4o)\s+(?:7B|9B|2B|72B|19B|8B|3\.5B×8|-)\s+((?:\d+(?:\.\d+)?⋆?\s+){11}\d+(?:\.\d+)?⋆?)\s*$/;

function mapModel(raw: string): string {
  const s = raw.trim();
  if (s === 'LLaVA') return 'llava-v1.6-mistral-7b';
  if (s === 'GLM-4V') return 'GLM-4V-9B';
  if (s === 'CogVLM2') return 'CogVLM2-19B-Chat';
  if (s === 'LLaVA-OneVision') return 'LLaVA-OneVision-7B';
  if (s === 'InternVL2.5') return 'InternVL2.5-8B';
  if (s === 'MiniCPM-o 2.6') return 'MiniCPM-o-2.6';
  if (s === 'GPT-4V') return 'GPT-4V';
  return guardSnapshot(s);
}

function parseHalf(section: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(ROW_RE);
    if (!m) continue;
    const nums = m[2]
      .replace(/⋆/g, '')
      .trim()
      .split(/\s+/)
      .map(Number);
    if (nums.length !== 12) continue;
    out.set(mapModel(m[1]), nums);
  }
  return out;
}

export default {
  benchmark: 'punchbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from PunchBench (ACL Anthology 2025.acl-long.49, Table 1), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean zero-shot accuracy (%) across all six PunchBench evaluation formats in Table 1 (Punchline Perception Yes/No, Matching, Multi-choice and Punchline Reasoning Yes/No, Matching, Generation), with zero-shot format accuracies in parts and CoT, 3-shot, and SC-CoQ mean accuracies in stats. Appendix C verifies llava-v1.6-mistral-7b and exact open model sizes, while undated GPT-4o is guarded.',
  aliases: {
    'llava-v1.6-mistral-7b': 'llava-v1-6-mistral-7b',
    'GLM-4V-9B': 'glm-4v-9b',
    'Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'CogVLM2-19B-Chat': 'cogvlm2-llama3-chat-19b',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'MiniCPM-o-2.6': 'minicpm-o-2-6',
    Aria: 'aria',
    'GPT-4V': 'gpt-4v',
  },
  parts: {
    percYesNo: { name: 'Perception Yes/No QA', group: 'Punchline Perception' },
    percMatching: { name: 'Perception Matching QA', group: 'Punchline Perception' },
    percMultiChoice: { name: 'Perception Multi-Choice QA', group: 'Punchline Perception' },
    reasYesNo: { name: 'Reasoning Yes/No QA', group: 'Punchline Reasoning' },
    reasMatching: { name: 'Reasoning Matching QA', group: 'Punchline Reasoning' },
    reasGeneration: { name: 'Reasoning Generation QA', group: 'Punchline Reasoning' },
  },
  stats: {
    cotAvg: {
      name: 'CoT Mean Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Unweighted mean accuracy across all six formats under Chain-of-Thought prompting (Table 1).',
    },
    threeShotAvg: {
      name: '3-Shot Mean Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Unweighted mean accuracy across all six formats under 3-shot prompting (Table 1).',
    },
    scCoqAvg: {
      name: 'SC-CoQ Mean Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Unweighted mean accuracy across all six formats under Simple-to-Complex Chain-of-Question prompting (Table 1).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const secA = sliceBetween(
      text,
      /Yes\/No QA\s+Matching QA\s+Multi-choice QA/i,
      /\(a\)\s*Punchline Perception/i,
      4000,
    );
    const secB = sliceBetween(
      text,
      /\(a\)\s*Punchline Perception/i,
      /\(b\)\s*Punchline Reasoning/i,
      4000,
    );

    const mapA = parseHalf(secA);
    const mapB = parseHalf(secB);

    if (mapA.size !== 12 || mapB.size !== 12) {
      throw new Error(`punchbench: expected 12 MLLMs in both halves of Table 1, got ${mapA.size} and ${mapB.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, a] of mapA.entries()) {
      const b = mapB.get(model);
      if (!b) continue;
      // Indices per half: [0]=ZS1, [1]=CoT1, [2]=3s1, [3]=SC1, [4]=ZS2, [5]=CoT2, [6]=3s2, [7]=SC2, [8]=ZS3, [9]=CoT3, [10]=3s3, [11]=SC3
      const zsVals = [a[0], a[4], a[8], b[0], b[4], b[8]];
      const cotVals = [a[1], a[5], a[9], b[1], b[5], b[9]];
      const s3Vals = [a[2], a[6], a[10], b[2], b[6], b[10]];
      const scVals = [a[3], a[7], a[11], b[3], b[7], b[11]];

      rows.push({
        model,
        score: round(zsVals.reduce((x, y) => x + y, 0) / 6, 2),
        metrics: {
          percYesNo: a[0],
          percMatching: a[4],
          percMultiChoice: a[8],
          reasYesNo: b[0],
          reasMatching: b[4],
          reasGeneration: b[8],
          cotAvg: round(cotVals.reduce((x, y) => x + y, 0) / 6, 2),
          threeShotAvg: round(s3Vals.reduce((x, y) => x + y, 0) / 6, 2),
          scCoqAvg: round(scVals.reduce((x, y) => x + y, 0) / 6, 2),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
