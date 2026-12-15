import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.826.pdf';

// Footnote 4 specifies exact OpenAI API snapshots: gpt-4o-2024-08-06 and gpt-4o-mini-2024-07-18.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-08-06',
  'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
};

const board: Leaderboard = {
  benchmark: 'groundbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2501.13573',
  feed: FEED,
  terms: 'Table 2 from the GroundBench ACL 2025 paper (2025.acl-long.826, ACL Anthology, CC BY 4.0).',
  headline: 'Average faithfulness (%) across the five long-form QA datasets in Table 2, with per-dataset faithfulness in parts and per-dataset response quality scores in stats. Per Appendix E, RECOMP evaluates Llama-2-7B-Chat and Llama-2-13B-Chat, while fine-tuned SFT, Self-RAG, and RHIO checkpoints are kept unlinked.',
  harnesses: 'system',
  aliases: {
    'Mistral-NeMo-12B-Instruct': 'mistral-nemo',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
  },
  parts: {
    clapnqFaith: { name: 'CLAPNQ Faithfulness', group: 'Dataset', unit: '%' },
    expertqaFaith: { name: 'ExpertQA Faithfulness', group: 'Dataset', unit: '%' },
    hagridFaith: { name: 'HAGRID Faithfulness', group: 'Dataset', unit: '%' },
    eli5Faith: { name: 'ELI5-WebGPT Faithfulness', group: 'Dataset', unit: '%' },
    quotesumFaith: { name: 'QuoteSum Faithfulness', group: 'Dataset', unit: '%' },
  },
  stats: {
    clapnqRl: { name: 'CLAPNQ ROUGE-L', unit: 'score', better: 'higher' },
    expertqaRl: { name: 'ExpertQA ROUGE-L', unit: 'score', better: 'higher' },
    hagridRl: { name: 'HAGRID ROUGE-L', unit: 'score', better: 'higher' },
    eli5Claim: { name: 'ELI5-WebGPT Claim Recall', unit: 'score', better: 'higher' },
    quotesumSem: { name: 'QuoteSum SEM-F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /CLAPNQ\s+ExpertQA\s+HAGRID\s+ELI5-WebGPT\s+QuoteSum/,
      /Table 2:\s*Experimental results on GroundBench/i,
      4000,
    );

    let backbone = '';
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const bm = line.match(/^\s*(Llama-2-(?:7B|13B))\s*$/);
      if (bm) {
        backbone = bm[1];
        continue;
      }
      const m = line.match(
        /^\s*(.+?)\s+((?:\d+\.\d+\s+){10}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawLabel = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const [cRl, cF, eRl, eF, hRl, hF, elCl, elF, qSem, qF, avgF] = nums;

      let modelName = rawLabel;
      let harness: string | undefined;
      if (rawLabel.startsWith('+') && backbone) {
        const meth = rawLabel.replace(/^\+\s*/, '').replace(/\s+/g, '');
        if (meth === 'RECOMP') {
          modelName = `${backbone}-Chat`;
          harness = 'RECOMP';
        } else if (meth === 'Self-RAG') {
          const size = backbone.endsWith('13B') ? '13B' : '7B';
          modelName = `Self-RAG-${size}`;
        } else if (meth === 'RHIO') {
          modelName = `${backbone} +RHIO`;
        } else {
          modelName = `${backbone} +${meth}`;
        }
      } else {
        backbone = '';
        modelName = MODEL_MAP[rawLabel] ?? rawLabel;
      }

      rows.push({
        model: guardSnapshot(modelName),
        harness,
        score: avgF,
        metrics: {
          clapnqFaith: cF,
          expertqaFaith: eF,
          hagridFaith: hF,
          eli5Faith: elF,
          quotesumFaith: qF,
          clapnqRl: cRl,
          expertqaRl: eRl,
          hagridRl: hRl,
          eli5Claim: elCl,
          quotesumSem: qSem,
        },
      });
    }
    if (rows.length !== 13) throw new Error(`groundbench: expected 13 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
