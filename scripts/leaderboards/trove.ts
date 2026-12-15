// TROVE evaluates LLMs on tracing generated sentences to source documents and classifying source relationships.
// Table 3 reports Macro and Micro Tracing (T-P, T-R, T-F1) and Relationship (R-P, R-R, R-F1) metrics
// alongside overall F1 for 11 LLMs under Direct Prompting (DP) and Retrieval-Augmented (RA) tracing.
// Overall F1 is the headline score, with Macro and Micro T-F1 and R-F1 kept in stats.
// Retrieval-only baselines (LCS, BM25, Dense, Union) do not perform relationship classification and are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.577.pdf';

const board: Leaderboard = {
  benchmark: 'trove',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.577/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.577/.',
  aliases: {
    'LLama3-8b': 'llama-3-8b',
    'Chatglm-6b': 'chatglm-6b',
    'Qwen1.5-7b': 'qwen1-5-7b',
    'Qwen2.5-7b': 'qwen2-5-7b',
    'Qwen1.5-14b': 'qwen1-5-14b',
    'Qwen2.5-14b': 'qwen2-5-14b',
  },
  stats: {
    macro_t_f1: { name: 'Macro Tracing F1', unit: '%', better: 'higher' },
    macro_r_f1: { name: 'Macro Relationship F1', unit: '%', better: 'higher' },
    micro_t_f1: { name: 'Micro Tracing F1', unit: '%', better: 'higher' },
    micro_r_f1: { name: 'Micro Relationship F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Experiment results of LLMs')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Open-Source') || !section.includes('Closed-Source')) {
      throw new Error('Missing Table 3 in TROVE paper');
    }

    const llmBlock = section.split('Open-Source')[1];
    if (!llmBlock) throw new Error('Missing Open-Source block in TROVE Table 3');

    const rows: LeaderboardRow[] = [];
    const lines = llmBlock.split('\n');
    const dpRe = /^(?:([A-Za-z0-9.\-]+)\s+)?DP\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/;
    const raRe = /^(?:(?:\(\d+B\)|[A-Za-z0-9.\-]+)\s+)?RA\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/;

    let pendingDp: { inlineModel?: string; nums: number[] } | undefined;
    let pendingModel: string | undefined;

    const addPair = (rawModel: string, dpNums: number[], raNums: number[]) => {
      const model = rawModel === 'Kimi' ? 'Kimi (snapshot unspecified)' : rawModel;
      const push = (setting: string, n: number[]) => {
        rows.push({
          model,
          setting,
          score: n[12],
          metrics: {
            macro_t_f1: n[2],
            macro_r_f1: n[5],
            micro_t_f1: n[8],
            micro_r_f1: n[11],
          },
        });
      };
      push('Direct Prompting', dpNums);
      push('Retrieval-Augmented', raNums);
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'Closed-Source') continue;
      const mDp = trimmed.match(dpRe);
      if (mDp) {
        pendingDp = { inlineModel: mDp[1], nums: mDp[2].trim().split(/\s+/).map(Number) };
        pendingModel = mDp[1];
        continue;
      }
      const mRa = trimmed.match(raRe);
      if (mRa) {
        const model = pendingModel ?? pendingDp?.inlineModel;
        if (!pendingDp || !model) throw new Error(`Missing model or DP row before RA line: ${trimmed}`);
        addPair(model, pendingDp.nums, mRa[1].trim().split(/\s+/).map(Number));
        pendingDp = undefined;
        pendingModel = undefined;
        continue;
      }
      if (/^[A-Za-z][A-Za-z0-9.\-]+$/.test(trimmed)) {
        pendingModel = trimmed;
      }
    }

    return checked(rows, 22);
  },
};

export default board;
