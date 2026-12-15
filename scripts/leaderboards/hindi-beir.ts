import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.220.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2409.05401';

const DATASET_KEYS: [RegExp, string][] = [
  [/^ArguAna$/i, 'arguana'],
  [/^FiQA-2018$/i, 'fiqa2018'],
  [/^TREC-COVID$/i, 'trec_covid'],
  [/^SCIDOCS$/i, 'scidocs'],
  [/^SciFact$/i, 'scifact'],
  [/^Touch[eé]-2020$/i, 'touche2020'],
  [/^NQ$/i, 'nq'],
  [/^FEVER$/i, 'fever'],
  [/^Climate-FEVER$/i, 'climate_fever'],
  [/^CC News Retrieval$/i, 'cc_news'],
  [/^Sangraha-IR$/i, 'sangraha_ir'],
  [/^MIRACL$/i, 'miracl'],
  [/^IndicQARetrieval$/i, 'indicqa'],
  [/^mMARCO$/i, 'mmarco'],
  [/^WikiPediaRetrieval$/i, 'wikipedia'],
];

export default {
  benchmark: 'hindi-beir',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Hindi-BEIR (NAACL 2025, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    arguana: { name: 'ArguAna', group: 'Datasets', unit: 'score', better: 'higher' },
    fiqa2018: { name: 'FiQA-2018', group: 'Datasets', unit: 'score', better: 'higher' },
    trec_covid: { name: 'TREC-COVID', group: 'Datasets', unit: 'score', better: 'higher' },
    scidocs: { name: 'SCIDOCS', group: 'Datasets', unit: 'score', better: 'higher' },
    scifact: { name: 'SciFact', group: 'Datasets', unit: 'score', better: 'higher' },
    touche2020: { name: 'Touche-2020', group: 'Datasets', unit: 'score', better: 'higher' },
    nq: { name: 'NQ', group: 'Datasets', unit: 'score', better: 'higher' },
    fever: { name: 'FEVER', group: 'Datasets', unit: 'score', better: 'higher' },
    climate_fever: { name: 'Climate-FEVER', group: 'Datasets', unit: 'score', better: 'higher' },
    cc_news: { name: 'CC News Retrieval', group: 'Datasets', unit: 'score', better: 'higher' },
    sangraha_ir: { name: 'Sangraha-IR', group: 'Datasets', unit: 'score', better: 'higher' },
    miracl: { name: 'MIRACL', group: 'Datasets', unit: 'score', better: 'higher' },
    indicqa: { name: 'IndicQARetrieval', group: 'Datasets', unit: 'score', better: 'higher' },
    mmarco: { name: 'mMARCO', group: 'Datasets', unit: 'score', better: 'higher' },
    wikipedia: { name: 'WikiPediaRetrieval', group: 'Datasets', unit: 'score', better: 'higher' },
  },
  headline:
    'Average NDCG@10 score (0 to 100 scale) across all 15 Hindi-BEIR retrieval datasets in Tables 2 and 3 of the NAACL 2025 paper, with per-dataset NDCG@10 scores in parts. Higher is better.',
  aliases: {
    'BGE-M3': 'bge-m3',
    'mE5-Base': 'multilingual-e5-base',
    LaBSE: 'labse',
    LASER: 'laser',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /BGE-M3\s+mE5-Base\s+mE5-Large\s+LaBSE/i, /Table 2:/i, 4000);
    const t2Models = ['BGE-M3', 'mE5-Base', 'mE5-Large', 'LaBSE', 'LASER', 'BM25', 'NLLB-E5 (3.3B)'];
    const t2Rows = parsePdfRows(sec2, { minNums: 7, maxNums: 7 });

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    for (const m of t2Models) byModel.set(m, { metrics: {} });

    const parseTableInto = (rows: { label: string; nums: number[] }[], models: string[]) => {
      for (const r of rows) {
        if (/^Average$/i.test(r.label)) {
          models.forEach((m, i) => {
            byModel.get(m)!.score = r.nums[i];
          });
          continue;
        }
        const entry = DATASET_KEYS.find(([re]) => re.test(r.label));
        if (!entry) continue;
        models.forEach((m, i) => {
          byModel.get(m)!.metrics[entry[1]] = r.nums[i];
        });
      }
    };

    // Average is filtered by isRefRow in parsePdfRows, so parse Average line directly
    parseTableInto(t2Rows, t2Models);
    const avg2Match = sec2.match(/^\s*Average\s+([\d.\s]+)$/m);
    if (!avg2Match) throw new Error('hindi-beir: Table 2 Average row not found');
    const avg2Nums = avg2Match[1].trim().split(/\s+/).map(Number);
    if (avg2Nums.length !== 7) throw new Error(`hindi-beir: expected 7 Table 2 averages, got ${avg2Nums.length}`);
    t2Models.forEach((m, i) => {
      byModel.get(m)!.score = avg2Nums[i];
    });

    // Also parse Table 3 for the 3 additional NLLB-E5 parameter sizes (600M distilled, 1.3B distilled, 1.3B)
    const sec3 = sliceBetween(text, /Dataset Name[\s\S]{0,120}1\.3B\s+3\.3B/i, /Table 3:/i, 4000);
    const left3 = sec3
      .split(/\r?\n/)
      .map((l) => l.slice(0, 74))
      .join('\n');
    const t3Models = ['NLLB-E5 (600M distilled)', 'NLLB-E5 (1.3B distilled)', 'NLLB-E5 (1.3B)', 'NLLB-E5 (3.3B)'];
    for (const m of t3Models.slice(0, 3)) byModel.set(m, { metrics: {} });
    const t3Rows = parsePdfRows(left3, { minNums: 4, maxNums: 4 });
    for (const r of t3Rows) {
      const entry = DATASET_KEYS.find(([re]) => re.test(r.label));
      if (!entry) continue;
      for (let i = 0; i < 3; i++) {
        byModel.get(t3Models[i])!.metrics[entry[1]] = r.nums[i];
      }
    }
    const avg3Match = left3.match(/^\s*Average\s+([\d.\s]+)$/m);
    if (!avg3Match) throw new Error('hindi-beir: Table 3 Average row not found');
    const avg3Nums = avg3Match[1].trim().split(/\s+/).map(Number);
    if (avg3Nums.length !== 4) throw new Error(`hindi-beir: expected 4 Table 3 averages, got ${avg3Nums.length}`);
    for (let i = 0; i < 3; i++) {
      byModel.get(t3Models[i])!.score = avg3Nums[i];
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, data] of byModel.entries()) {
      if (data.score === undefined || Object.keys(data.metrics).length !== 15) {
        throw new Error(`hindi-beir: incomplete data for ${model} (datasets=${Object.keys(data.metrics).length})`);
      }
      rows.push({ model, score: data.score, metrics: data.metrics });
    }
    if (rows.length !== 10) throw new Error(`hindi-beir: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
