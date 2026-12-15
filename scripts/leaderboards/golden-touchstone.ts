import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.1227.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2411.06272';

// Column order in Table 2 (English, 7 models)
const EN_MODELS = [
  guardSnapshot('GPT-4o'),
  'FinMA-7B-full',
  'Qwen3-8B',
  'Llama-3-8B-Instruct',
  'FinGPT-8B-lora',
  guardSnapshot('Mistral-7B'),
  'Touchstone-GPT',
] as const;

// Column order in Table 3 (Chinese, 6 models)
const CN_MODELS = [
  guardSnapshot('GPT-4o'),
  'Qwen3-8B',
  'Llama-3-8B-Instruct',
  'CFGPT1-7B-Full',
  'DISC-FinLLM-Full',
  'Touchstone-GPT',
] as const;

function parseMetricMatrix(section: string, expectedCols: number): number[][] {
  const rows: number[][] = [];
  for (const line of section.split(/\r?\n/)) {
    const nums = [...line.matchAll(/-?\d+\.\d{4}/g)].map((m) => Number(m[0]));
    if (nums.length === expectedCols) rows.push(nums);
  }
  return rows;
}

function mean(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export default {
  benchmark: 'golden-touchstone',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Golden Touchstone (ACL Anthology 2025.findings-emnlp.1227, Tables 2 and 3), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean score across all eight English financial task families from Table 2 (0 to 1 scale, higher is better, averaging per-task dataset metrics), with per-task English scores in parts and Chinese eight-task average from Table 3 reported as a stat for bilingual models. Undated GPT-4o and Mistral-7B snapshots are guarded.',
  aliases: {
    'Qwen3-8B': 'qwen3-8b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
  },
  parts: {
    sentiment: { name: 'Sentiment Analysis', group: 'English Task', unit: 'score' },
    classification: { name: 'Classification', group: 'English Task', unit: 'score' },
    entityExtraction: { name: 'Entity Extraction', group: 'English Task', unit: 'score' },
    relationExtraction: { name: 'Relation Extraction', group: 'English Task', unit: 'score' },
    multipleChoice: { name: 'Multiple Choice', group: 'English Task', unit: 'score' },
    summarization: { name: 'Summarization', group: 'English Task', unit: 'score' },
    questionAnswering: { name: 'Question Answering', group: 'English Task', unit: 'score' },
    stockMovement: { name: 'Stock Movement Prediction', group: 'English Task', unit: 'score' },
  },
  stats: {
    chineseAvg: {
      name: 'Chinese Tasks Mean Score',
      unit: 'score',
      better: 'higher',
      note: 'Unweighted mean score across all eight Chinese financial task families from Table 3 (for models evaluated on both English and Chinese splits).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 2: 22 metric rows x 7 English models
    const secEn = sliceBetween(
      text,
      /Table 2:\s*Performance metrics of financial large language models across English tasks/i,
      /Table 3:\s*Performance metrics of financial large language models across chinese tasks/i,
      8000,
    );
    const enMat = parseMetricMatrix(secEn, 7);
    if (enMat.length !== 22) {
      throw new Error(`golden-touchstone: expected 22 English metric rows in Table 2, got ${enMat.length}`);
    }

    // Table 3: 17 metric rows x 6 Chinese models
    const secCn = sliceBetween(
      text,
      /Table 3:\s*Performance metrics of financial large language models across chinese tasks/i,
      /4\.2\s+Benchmarks for FinLLMs/i,
      7000,
    );
    const cnMat = parseMetricMatrix(secCn, 6);
    if (cnMat.length !== 17) {
      throw new Error(`golden-touchstone: expected 17 Chinese metric rows in Table 3, got ${cnMat.length}`);
    }

    // Compute Chinese 8-task mean for each model in Table 3
    // Rows: 0-1 Sentiment(FinFe), 2 Class(FinNL), 3 Entity(FinESE), 4 Rel(FinRE), 5-8 MC(FinEval+CPA), 9-12 Sum(FinNA), 13-14 QA(FinQa+FinCQa), 15-16 Stock(CMIN-CN)
    const cnAvgByModel = new Map<string, number>();
    for (let c = 0; c < CN_MODELS.length; c++) {
      const col = (r: number) => cnMat[r][c];
      const tasks = [
        mean([col(0), col(1)]),
        col(2),
        col(3),
        col(4),
        mean([col(5), col(6), col(7), col(8)]),
        mean([col(9), col(10), col(11), col(12)]),
        mean([col(13), col(14)]),
        mean([col(15), col(16)]),
      ];
      cnAvgByModel.set(CN_MODELS[c], round(mean(tasks), 4));
    }

    // Compute English 8-task scores for each model in Table 2
    // Rows: 0-5 Sentiment(FPB/Fiqa-SA/Headlines), 6-9 Class(FOMC/lendingclub), 10 Entity(NER), 11 Rel(FinRE), 12-13 MC(CFA), 14-17 Sum(EDTSUM), 18-19 QA(Finqa/Convfinqa), 20-21 Stock(CMIN-US)
    return EN_MODELS.map((model, c) => {
      const col = (r: number) => enMat[r][c];
      const sentiment = round(mean([col(0), col(1), col(2), col(3), col(4), col(5)]), 4);
      const classification = round(mean([col(6), col(7), col(8), col(9)]), 4);
      const entityExtraction = round(col(10), 4);
      const relationExtraction = round(col(11), 4);
      const multipleChoice = round(mean([col(12), col(13)]), 4);
      const summarization = round(mean([col(14), col(15), col(16), col(17)]), 4);
      const questionAnswering = round(mean([col(18), col(19)]), 4);
      const stockMovement = round(mean([col(20), col(21)]), 4);

      const overall = round(
        mean([
          sentiment,
          classification,
          entityExtraction,
          relationExtraction,
          multipleChoice,
          summarization,
          questionAnswering,
          stockMovement,
        ]),
        4,
      );

      const metrics: Record<string, number> = {
        sentiment,
        classification,
        entityExtraction,
        relationExtraction,
        multipleChoice,
        summarization,
        questionAnswering,
        stockMovement,
      };
      const cnAvg = cnAvgByModel.get(model);
      if (cnAvg !== undefined) metrics.chineseAvg = cnAvg;

      return {
        model,
        score: overall,
        metrics,
      };
    });
  },
} satisfies Leaderboard;
