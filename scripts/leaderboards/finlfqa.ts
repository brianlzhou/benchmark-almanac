import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';

// FinLFQA (arXiv:2510.06426, Findings of EMNLP 2025)
// Table 6: Test set results across 8 LLMs under 3 attribution-generation
// paradigms (Post-hoc, End-to-end Generation, Iterative Refinement).
// Table 4 specifies exact model checkpoints:
//   GPT-4o -> gpt-4o-2024-08-06
//   Qwen2.5-72B -> Qwen/Qwen2.5-72B-Instruct
//   Llama-3.3-70B -> meta-llama/Llama-3.3-70B-Instruct
//   Llama-3.2-1B -> meta-llama/Llama-3.2-1B-Instruct
//   Llama-3.2-3B -> meta-llama/Llama-3.2-3B-Instruct
//   Mistral-Small-24B -> mistralai/Mistral-Small-24B-Instruct-2501 (Mistral Small 3)
//   Mistral-8x22B -> mistralai/Mixtral-8x22B-Instruct-v0.1
//   phi-4 -> microsoft/phi-4

const ARXIV_ID = '2510.06426';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-08-06',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Llama-3.2-1B': 'Llama 3.2 1B',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Mistral-Small-24B': 'Mistral Small 3 (24B, 2501)',
  'Mistral-8x22B': 'Mixtral-8x22B',
  'phi-4': 'Phi-4',
};

const SETTINGS = new Map<string, string>([
  ['Post-hoc', 'Post-hoc'],
  ['End-to-end Generation', 'End-to-end'],
  ['Iterative Refinement', 'Iterative Refinement'],
]);

function parseSpacedNum(cell: string): number | undefined {
  // Table 6 contains a LaTeXML spacing artifact "1 3.5" for 13.5 in GPT-4o Post-hoc.
  const compact = cleanLtxCell(cell).replace(/(\d)\s+(\d)/g, '$1$2');
  return firstNum(compact);
}

export default {
  benchmark: 'finlfqa',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Numerical F1 (%) on the FinLFQA test set (Table 6), evaluated across Post-hoc, End-to-end, and Iterative Refinement attribution paradigms for long-form financial report question answering.',
  terms:
    'Published under the arXiv.org perpetual non-exclusive license (arXiv:2510.06426).',
  parts: {
    evidenceF1: {
      name: 'Evidence F1',
      unit: '%',
      note: 'Clause-level supporting evidence attribution F1.',
    },
    execSuccess: {
      name: 'Code Execution',
      unit: '%',
      note: 'Percentage of generated Python calculation snippets executing to the verified numerical result.',
    },
    knowledgeRecall: {
      name: 'Knowledge Recall',
      unit: '%',
      note: 'Recall of relevant financial domain knowledge concepts.',
    },
  },
  stats: {
    judgeScore: {
      name: 'LLM-as-a-Judge',
      unit: 'score',
      better: 'higher',
      note: 'GPT-4o judge total score on a 3 to 15 scale summing Accuracy, Numerical Correctness, and Evidence Entailment.',
    },
    numPrec: {
      name: 'Numerical Precision',
      unit: '%',
      better: 'higher',
    },
    numRecall: {
      name: 'Numerical Recall',
      unit: '%',
      better: 'higher',
    },
    rougeL: {
      name: 'ROUGE-L',
      unit: '%',
      better: 'higher',
    },
    bertScore: {
      name: 'BERTScore',
      unit: '%',
      better: 'higher',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const table = tables.find(
      (t) => /Table\s*6\b/i.test(t.caption) && /test set/i.test(t.caption),
    );
    if (!table) throw new Error('finlfqa: Table 6 (test set) not found');

    const rows: LeaderboardRow[] = [];
    let currentSetting = '';

    for (const r of table.rows) {
      const label = cleanLtxCell(r[0] ?? '');
      if (!label) continue;
      const matchedSetting = SETTINGS.get(label);
      if (matchedSetting) {
        currentSetting = matchedSetting;
        continue;
      }
      if (!currentSetting) continue;
      if (/^Model$/i.test(label)) continue;
      if (r.length < 12) continue;

      const evF1 = parseSpacedNum(r[3] ?? '');
      const execSucc = parseSpacedNum(r[4] ?? '');
      const knowlRec = parseSpacedNum(r[5] ?? '');
      const rougeL = parseSpacedNum(r[6] ?? '');
      const bertScore = parseSpacedNum(r[7] ?? '');
      const judgeScore = parseSpacedNum(r[8] ?? '');
      const numPrec = parseSpacedNum(r[9] ?? '');
      const numRec = parseSpacedNum(r[10] ?? '');
      const numF1 = parseSpacedNum(r[11] ?? '');

      if (numF1 === undefined) continue;

      const model = MODEL_MAP[label] ?? label;
      const metrics: Record<string, number> = {};
      if (evF1 !== undefined) metrics.evidenceF1 = evF1;
      if (execSucc !== undefined) metrics.execSuccess = execSucc;
      if (knowlRec !== undefined) metrics.knowledgeRecall = knowlRec;
      if (judgeScore !== undefined) metrics.judgeScore = judgeScore;
      if (numPrec !== undefined) metrics.numPrec = numPrec;
      if (numRec !== undefined) metrics.numRecall = numRec;
      if (rougeL !== undefined) metrics.rougeL = rougeL;
      if (bertScore !== undefined) metrics.bertScore = bertScore;

      rows.push({
        model,
        setting: currentSetting,
        score: numF1,
        metrics,
      });
    }

    if (rows.length < 24) {
      throw new Error(`finlfqa: expected 24 rows from Table 6, got ${rows.length}`);
    }

    return rows;
  },
} satisfies Leaderboard;
