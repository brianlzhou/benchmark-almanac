import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.154.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-naacl.154/';

export default {
  benchmark: 'medeureka',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MedEureka (NAACL 2025 Findings, Table 3), licensed under CC BY 4.0.',
  parts: {
    exact_hr10: { name: 'Mean Exact HR@10', unit: 'score', better: 'higher' },
    table_mrr10: { name: 'Table MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
    literature_mrr10: { name: 'Literature MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
    kb_mrr10: { name: 'KB MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
    term_mrr10: { name: 'Term MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
    ehr_mrr10: { name: 'EHR MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
    dialogue_mrr10: { name: 'Dialogue MRR@10', group: 'MRR@10 by Type', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean MRR@10 across all 18 bilingual medical retrieval datasets in Table 3 of the MedEureka paper (NAACL 2025 Findings), restricted to the eight dense multilingual embedding models evaluated on all 18 datasets. Higher is better. Monolingual models and sparse retrieval baselines are omitted to preserve apples-to-apples comparisons.',
  aliases: {
    'bge-m3': 'bge-m3',
    'text-embedding-ada-002': 'text-embedding-ada-002',
    'text-embedding-3-large': 'text-embedding-3-large',
    'gte-Qwen2-1.5B-instruct': 'gte-qwen2-1-5b-instruct',
    'gte-Qwen2-7B-instruct': 'gte-qwen2-7b-instruct',
    'bge-multilingual-gemma2': 'bge-multilingual-gemma2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Advanced instruction-fine-tuned Embedding Models \(without instruction\)/i, /Table 3:/i, 12000);
    const mrrMap = new Map<string, number[]>();
    const hrMap = new Map<string, number[]>();
    let mode: 'mrr' | 'hr' = 'mrr';

    for (const line of sec.split(/\r?\n/)) {
      if (/\bMRR@10\b/.test(line)) {
        mode = 'mrr';
        continue;
      }
      if (/\bExact HR@10\b/.test(line)) {
        mode = 'hr';
        continue;
      }
      const parsed = parsePdfRows(line, { minNums: 18, maxNums: 18 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      if (r.nums.some((v) => !Number.isFinite(v))) continue;
      if (mode === 'mrr') mrrMap.set(r.label, r.nums);
      else hrMap.set(r.label, r.nums);
    }

    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];
    for (const [label, mrr] of mrrMap) {
      if (/\(sparse\)/i.test(label)) continue;
      const hr = hrMap.get(label);
      const metrics: Record<string, number> = {
        table_mrr10: avg(mrr.slice(0, 2)),
        literature_mrr10: avg(mrr.slice(2, 4)),
        kb_mrr10: avg(mrr.slice(4, 6)),
        term_mrr10: avg(mrr.slice(6, 11)),
        ehr_mrr10: avg(mrr.slice(11, 15)),
        dialogue_mrr10: avg(mrr.slice(15, 18)),
      };
      if (hr) metrics.exact_hr10 = avg(hr);
      rows.push({
        model: label,
        score: avg(mrr),
        metrics,
      });
    }
    if (rows.length !== 8) throw new Error(`medeureka: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
