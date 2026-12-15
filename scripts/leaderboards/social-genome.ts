import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.1264.pdf';

// Table 2 specifies LongVA (7B, Qwen2-Extended) and LLaVA-Video (7B, Qwen2); GPT-4o and Gemini-1.5-Flash are undated.
const MODEL_MAP: Record<string, string> = {
  LongVA: 'LongVA-7B',
  'LLaVA-Video': 'LLaVA-Video-7B-Qwen2',
  'LLaVA-Video-Only': 'LLaVA-Video-Only-7B-Qwen2',
  'Gemini-1.5-Flash': 'Gemini 1.5 Flash',
};

const board: Leaderboard = {
  benchmark: 'social-genome',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.15109',
  feed: FEED,
  terms: 'Tables 4 and 5 from the Social Genome EMNLP 2025 paper (2025.emnlp-main.1264, ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot (k=0) Chain-of-Thought social inference accuracy (0 to 1) on Social Genome from Table 4, with No-Chain zero-shot accuracy, few-shot (k=1 to 16) Chain accuracies, and Table 5 zero-shot trace and step similarity scores in stats.',
  stats: {
    noChainK0: { name: 'Zero-Shot No-Chain Accuracy', unit: 'score', better: 'higher' },
    chainK1: { name: '1-Shot Chain Accuracy', unit: 'score', better: 'higher' },
    chainK2: { name: '2-Shot Chain Accuracy', unit: 'score', better: 'higher' },
    chainK4: { name: '4-Shot Chain Accuracy', unit: 'score', better: 'higher' },
    chainK8: { name: '8-Shot Chain Accuracy', unit: 'score', better: 'higher' },
    chainK16: { name: '16-Shot Chain Accuracy', unit: 'score', better: 'higher' },
    simTraceK0: { name: 'Zero-Shot Similarity-Trace', unit: 'score', better: 'higher' },
    simStepK0: { name: 'Zero-Shot Similarity-Step', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t4 = sliceBetween(
      text,
      /Table 4:\s*Social Inference Accuracy/i,
      /Table 5:\s*Model performance for semantic/i,
      4000,
    );
    const t5 = sliceBetween(
      text,
      /Table 5:\s*Model performance for semantic/i,
      /Table 6:\s*Model Performance for metrics related/i,
      5000,
    );

    const simTrace = new Map<string, number>();
    const simStep = new Map<string, number>();
    let curMetric = '';
    for (const line of t5.split(/\r?\n/)) {
      if (/Similariy-Trace|Similarity-Trace/i.test(line)) curMetric = 'trace';
      else if (/Similarity-Step/i.test(line)) curMetric = 'step';
      else if (/Similarity-Num Steps|EmotionMetric|DifferenceSequenceMetric/i.test(line)) curMetric = 'other';
      if (curMetric !== 'trace' && curMetric !== 'step') continue;
      const m = line.match(
        /(VideoChat2?|Video-ChatGPT|LongVA|LLaVA-Video|GPT-4o|Gemini-1\.5-Flash)\s+(0\.\d+)\*?\s+/,
      );
      if (!m) continue;
      const key = m[1] === 'VideoChat' ? 'VideoChat2' : m[1];
      if (curMetric === 'trace') simTrace.set(key, Number(m[2]));
      else simStep.set(key, Number(m[2]));
    }

    const chainData = new Map<string, number[]>();
    const noChainK0 = new Map<string, number>();
    let curModel = '';
    for (const line of t4.split(/\r?\n/)) {
      const cm = line.match(
        /^\s*(VideoChat2|Video-ChatGPT|LongVA|LLaVA-Video-Only|LLaVA-Video|GPT-4o|Gemini-1\.5-Flash)\s+Chain\s+((?:0\.\d+\s+){5}0\.\d+)\s*$/,
      );
      if (cm) {
        curModel = cm[1];
        chainData.set(curModel, cm[2].trim().split(/\s+/).map(Number));
        continue;
      }
      const nm = line.match(/^\s*No Chain\s+(0\.\d+)\s+/);
      if (nm && curModel) {
        noChainK0.set(curModel, Number(nm[1]));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawName, vals] of chainData) {
      const mapped = MODEL_MAP[rawName] ?? rawName;
      const metrics: Record<string, number> = {
        chainK1: vals[1],
        chainK2: vals[2],
        chainK4: vals[3],
        chainK8: vals[4],
        chainK16: vals[5],
      };
      const nc = noChainK0.get(rawName);
      if (nc !== undefined) metrics.noChainK0 = nc;
      const st = simTrace.get(rawName);
      if (st !== undefined) metrics.simTraceK0 = st;
      const ss = simStep.get(rawName);
      if (ss !== undefined) metrics.simStepK0 = ss;
      rows.push({
        model: guardSnapshot(mapped),
        score: vals[0],
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`social-genome: expected 7 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
