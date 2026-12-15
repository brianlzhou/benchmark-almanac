import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1263.pdf';

// Section 5.1 specifies full VLM names for Table 1 and Table 2 columns
const OPEN_MODELS = [
  'Qwen2.5-VL-7B-Instruct',
  'Qwen3-VL-8B-Instruct',
  'Lingshu-7B',
  'Fleming-VL-8B',
  'HuatuoGPT-Vision-7B',
  'HuatuoGPT-Vision-34B',
];

const CLOSED_MODELS = [
  'Moonshot-v1',
  'Doubao-1.6',
  'Qwen-VL-Plus',
  'GLM-4.5V',
  'GPT-4o',
  'GPT-5.1',
  'Gemini 3 Pro',
];

const ACC_TASKS: [string, RegExp][] = [
  ['organRec', /Organ Recognition\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['diseaseDet', /Disease Det\.\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['segMask', /Seg\. Mask Analysis\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['visualChoice', /Visual Choice\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['visualRetrieval', /Visual Retrieval\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['tempAnalysis', /Temp\. Analysis\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['spatialOrder', /Spatial Ordering\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['medCounting', /Medical Counting\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['videoUnderst', /Video Underst\.\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
  ['closedVqa', /Closed VQA\s+Acc\s+((?:\d+\.\d{2}\s*)+)/],
];

function extractRows(sec: string, models: string[]): LeaderboardRow[] {
  const n = models.length;
  const accMap: Record<string, number[]> = {};
  for (const [key, re] of ACC_TASKS) {
    const m = sec.match(re);
    if (!m) throw new Error(`MedMultiBench missing task ${key}`);
    const nums = m[1].trim().split(/\s+/).map(Number);
    if (nums.length !== n) throw new Error(`MedMultiBench ${key}: expected ${n} cols, got ${nums.length}`);
    accMap[key] = nums;
  }
  const bsMatches = [...sec.matchAll(/\bBS\s+((?:\d+\.\d{2}\s*)+)/g)].map((m) => m[1].trim().split(/\s+/).map(Number));
  const rlMatches = [...sec.matchAll(/\bR-L\s+((?:\d+\.\d{2}\s*)+)/g)].map((m) => m[1].trim().split(/\s+/).map(Number));

  const rows: LeaderboardRow[] = [];
  for (let i = 0; i < n; i++) {
    const metrics: Record<string, number> = {};
    const vals: number[] = [];
    for (const [key] of ACC_TASKS) {
      metrics[key] = accMap[key][i];
      vals.push(accMap[key][i]);
    }
    if (bsMatches.length === 3 && bsMatches.every((r) => r.length === n)) {
      metrics.meanBertScore = round((bsMatches[0][i] + bsMatches[1][i] + bsMatches[2][i]) / 3, 2);
    }
    if (rlMatches.length === 3 && rlMatches.every((r) => r.length === n)) {
      metrics.meanRougeL = round((rlMatches[0][i] + rlMatches[1][i] + rlMatches[2][i]) / 3, 2);
    }
    rows.push({
      model: guardSnapshot(models[i]),
      score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
      metrics,
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'medmultibench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1263/',
  feed: FEED,
  terms: 'Tables 1 and 2 from the MedMultiBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean closed-ended accuracy (%) averaged across all ten closed-ended medical multi-image subtasks on MedMultiBench (Tables 1 and 2), with mean open-ended BERTScore and ROUGE-L in stats.',
  parts: {
    organRec: { name: 'Organ Recognition', group: 'Joint Reasoning', unit: '%' },
    diseaseDet: { name: 'Disease Detection', group: 'Joint Reasoning', unit: '%' },
    segMask: { name: 'Segmentation Mask Analysis', group: 'Joint Reasoning', unit: '%' },
    visualChoice: { name: 'Visual Choice', group: 'Comparative Analysis', unit: '%' },
    visualRetrieval: { name: 'Visual Retrieval', group: 'Comparative Analysis', unit: '%' },
    tempAnalysis: { name: 'Temporal Analysis', group: 'Comprehensive Perception', unit: '%' },
    spatialOrder: { name: 'Spatial Ordering', group: 'Comprehensive Perception', unit: '%' },
    medCounting: { name: 'Medical Counting', group: 'Comprehensive Perception', unit: '%' },
    videoUnderst: { name: 'Video Understanding', group: 'Comprehensive Perception', unit: '%' },
    closedVqa: { name: 'Closed VQA', group: 'In-Context Learning', unit: '%' },
  },
  stats: {
    meanBertScore: { name: 'Mean Open-Ended BERTScore', unit: 'score', better: 'higher' },
    meanRougeL: { name: 'Mean Open-Ended ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(text, /Table 1:\s*Main results on open-source models/, /their domain specificity|5\.2\s+Main Results|Table 2:/, 4000);
    const t2 = sliceBetween(text, /Table 2:\s*Main results on closed-source models/, /Figure \d+:|Table 3:|5\.3\s|\n\s*CT\b/, 4000);
    return [...extractRows(t1, OPEN_MODELS), ...extractRows(t2, CLOSED_MODELS)];
  },
};

export default board;
