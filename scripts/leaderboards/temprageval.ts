import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.167.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT4o-mini': 'GPT-4o-mini',
  'Llama3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'Llama3.1-70B-Instruct': 'Llama-3.1-70B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'temprageval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.15540',
  feed: FEED,
  terms: 'Table 3 from the TempRAGEval EMNLP 2025 Findings paper (2025.findings-emnlp.167, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Direct Prompt Exact Match (%) across TempRAGEval-TimeQA and TempRAGEval-SituatedQA from Table 3, with per-subset Direct Prompt EM in parts and Direct Prompt F1, Direct CoT, RAG-Concat, MRAG-Concat, and Self-MRAG mean EM scores in stats.',
  parts: {
    timeqaEm: { name: 'TimeQA Direct Prompt EM', group: 'Subset', unit: '%' },
    situatedqaEm: { name: 'SituatedQA Direct Prompt EM', group: 'Subset', unit: '%' },
  },
  stats: {
    directF1Mean: { name: 'Direct Prompt Mean F1', unit: '%', better: 'higher' },
    directCotEmMean: { name: 'Direct CoT Mean EM', unit: '%', better: 'higher' },
    ragConcatEmMean: { name: 'RAG-Concat Mean EM', unit: '%', better: 'higher' },
    mragConcatEmMean: { name: 'MRAG-Concat Mean EM', unit: '%', better: 'higher' },
    selfMragEmMean: { name: 'Self-MRAG Mean EM', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /T EMP RAGE VAL-TimeQA\s+T EMP RAGE VAL-SituatedQA/,
      /Table 3:\s*End-to-end QA performance comparison/i,
      4000,
    );

    interface MethodScores {
      tEm: number;
      tF1: number;
      sEm: number;
      sF1: number;
    }
    const byModel = new Map<string, Map<string, MethodScores>>();
    let curModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const hm = line.match(/^\s*(GPT4o-mini|TIMO|Llama3\.1-8B-Instruct|Llama3\.1-70B-Instruct)\s*$/);
      if (hm) {
        curModel = hm[1];
        if (!byModel.has(curModel)) byModel.set(curModel, new Map());
        continue;
      }
      if (!curModel) continue;
      const m = line.match(
        /^\s*(Direct Prompt|Direct CoT|RAG-Concat|MRAG-Concat|Self-MRAG)\s+(?:-|\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(?:-|\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      byModel.get(curModel)!.set(m[1], {
        tEm: Number(m[2]),
        tF1: Number(m[3]),
        sEm: Number(m[4]),
        sF1: Number(m[5]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, methods] of byModel) {
      const dp = methods.get('Direct Prompt');
      if (!dp) continue;
      const metrics: Record<string, number> = {
        timeqaEm: dp.tEm,
        situatedqaEm: dp.sEm,
        directF1Mean: round((dp.tF1 + dp.sF1) / 2, 2),
      };
      const addMeanEm = (key: string, label: string) => {
        const s = methods.get(label);
        if (s) metrics[key] = round((s.tEm + s.sEm) / 2, 2);
      };
      addMeanEm('directCotEmMean', 'Direct CoT');
      addMeanEm('ragConcatEmMean', 'RAG-Concat');
      addMeanEm('mragConcatEmMean', 'MRAG-Concat');
      addMeanEm('selfMragEmMean', 'Self-MRAG');
      const mapped = MODEL_MAP[rawModel] ?? rawModel;
      rows.push({
        model: guardSnapshot(mapped),
        score: round((dp.tEm + dp.sEm) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 4) throw new Error(`temprageval: expected 4 model rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
