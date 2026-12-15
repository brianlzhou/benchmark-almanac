import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.903.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.19293';

export default {
  benchmark: '100-longbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from 100-LongBench (ACL Anthology 2025.findings-acl.903, Table 7), licensed under CC BY 4.0.',
  stats: {
    base_ability: {
      name: 'Base Ability (2k to 6k)',
      unit: 'score',
      better: 'higher',
      note: 'Average score across short contexts (2k, 4k, and 6k tokens).',
    },
    long_score: {
      name: 'LongScore (LC)',
      unit: 'score',
      better: 'higher',
      note: 'Relative percentage change from short-context Base Ability across 8k to 128k contexts.',
    },
  },
  headline:
    'Average score across all eight 100-LongBench tasks over 8k, 16k, 32k, 64k, and 128k context lengths in Table 7 of ACL Anthology 2025.findings-acl.903, alongside short-context Base Ability and LongScore (LC). Qwen2.5 models use YaRN to extend context to 128k.',
  aliases: {
    'llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Phi-3-128k-medium': 'phi-3-medium-128k-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Llama3.2-3B-Instruct': 'llama-3-2-3b',
    'Phi-3-128k-mini': 'phi-3-mini-128k-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama3.2-1B-Instruct': 'llama-3-2-1b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 7:\s*Results of the average performance of five/i,
      /Figure 14|17575|100-LongBench/i,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    const pendingModels: string[] = [];
    const pendingBase: number[] = [];
    const pendingAvg: number[] = [];
    const pendingLc: number[] = [];

    const flushPending = () => {
      if (
        pendingModels.length > 0 &&
        pendingModels.length === pendingBase.length &&
        pendingModels.length === pendingAvg.length &&
        pendingModels.length === pendingLc.length
      ) {
        for (let i = 0; i < pendingModels.length; i++) {
          rows.push({
            model: guardSnapshot(pendingModels[i]),
            score: pendingAvg[i],
            metrics: {
              base_ability: pendingBase[i],
              long_score: pendingLc[i],
            },
          });
        }
        pendingModels.length = 0;
        pendingBase.length = 0;
        pendingAvg.length = 0;
        pendingLc.length = 0;
      }
    };

    const modelPat =
      /(llama-3\.1-70B-Instruct|Qwen2\.5-14B-Instruct|Phi-3-128k-medium|Qwen2\.5-7B-Instruct|Llama3\.2-3B-Instruct|Phi-3-128k-mini|Llama-3\.1-8B-Instruct|Llama3\.2-1B-Instruct)/i;

    for (const line of sec.split(/\r?\n/)) {
      // Single-line full row: <model> <32K|128K> <base>(r) <avg>(r) <lc>(r)
      const full = line.match(
        new RegExp(
          `${modelPat.source}\\s+(?:32K|128K)\\s+(\\d+\\.\\d+)\\(\\d+\\)\\s+(\\d+\\.\\d+)\\(\\d+\\)\\s+([−-]\\d+\\.\\d+)\\(\\d+\\)`,
          'i',
        ),
      );
      if (full) {
        flushPending();
        const model = cleanCell(full[1]);
        const base = Number(full[2]);
        const avg = Number(full[3]);
        const lc = Number(full[4].replace(/^−/, '-'));
        rows.push({
          model: guardSnapshot(model),
          score: avg,
          metrics: { base_ability: base, long_score: lc },
        });
        continue;
      }
      // Wrapped two-row block (Llama3.2-3B-Instruct & Phi-3-128k-mini)
      const mOnly = line.match(new RegExp(`${modelPat.source}\\s+(?:32K|128K)\\s*$`, 'i'));
      if (mOnly) {
        pendingModels.push(cleanCell(mOnly[1]));
        continue;
      }
      if (pendingModels.length > 0) {
        const valOnly = line.match(/\s{6,}([−-]?\d+\.\d+)\(\d+\)\s*$/);
        if (valOnly) {
          const v = Number(valOnly[1].replace(/^−/, '-'));
          if (pendingBase.length < pendingModels.length) pendingBase.push(v);
          else if (pendingAvg.length < pendingModels.length) pendingAvg.push(v);
          else if (pendingLc.length < pendingModels.length) pendingLc.push(v);
          flushPending();
        }
      }
    }
    flushPending();
    if (rows.length !== 8) throw new Error(`100-longbench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
