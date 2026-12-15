import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1635.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-3B': 'Qwen2.5-3B',
  'LLaMA3.2-3B': 'Llama-3.2-3B-Instruct',
  'Qwen2-7B': 'Qwen2-7B-Instruct',
  'LLaMA3-8B': 'Llama-3-8B-Instruct',
  'LawyerLLaMA-13B': 'LawyerLLaMA-13B',
  'Qwen3-14B': 'Qwen3-14B',
  'Qwen-PLUS': 'Qwen-Plus (snapshot unspecified)',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'defgen-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1635/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the DefGen-Bench ACL 2026 paper (2026.acl-long.1635, ACL Anthology, CC BY 4.0).',
  headline: 'DefGen-Bench BERTScore (0 to 100 scale) from Tables 3 and 4 across Vanilla, CoT, and RAG prompting plus separate SFT and KHI variants, with ROUGE-1, ROUGE-2, ROUGE-L, and GPTScore in stats.',
  harnesses: 'system',
  stats: {
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    gptScore: { name: 'GPTScore', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec3 = sliceBetween(text, /Table 3:\s*Comparsion on open-source LLMs/, /prompts used for RAG/, 7000);
    const sec4 = sliceBetween(text, /Table 4:\s*Comparison on closed-source/, /Implementation Details\./, 3500);

    const rows: LeaderboardRow[] = [];

    // Table 3: BART, Longformer, and 6 open-source LLM blocks (6 methods each: Vanilla, SFT, RAG, CoT, KHI-E, KHI-T).
    const t3Lines = sec3.split(/\r?\n/);
    const blockModels = ['Qwen2.5-3B', 'LLaMA3.2-3B', 'Qwen2-7B', 'LLaMA3-8B', 'LawyerLLaMA-13B', 'Qwen3-14B'];
    let blockIdx = -1;
    let methodCount = 0;

    for (const line of t3Lines) {
      const mPlain = line.match(/^\s*(BART|Longformer)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+/);
      if (mPlain) {
        rows.push({
          model: cleanCell(mPlain[1]),
          score: round(Number(mPlain[5]), 2),
          metrics: {
            rouge1: round(Number(mPlain[2]), 2),
            rouge2: round(Number(mPlain[3]), 2),
            rougeL: round(Number(mPlain[4]), 2),
            gptScore: round(Number(mPlain[6]), 2),
          },
        });
        continue;
      }

      const mMethod = line.match(
        /^\s*(?:[A-Za-z0-9.\-]+\s+)?(Vanilla|SFT|RAG|CoT|KHI-E \(Ours\)|KHI-T \(Ours\))\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+/,
      );
      if (!mMethod) continue;
      const method = cleanCell(mMethod[1]);
      if (method === 'Vanilla') {
        blockIdx++;
        methodCount = 0;
      }
      if (blockIdx < 0 || blockIdx >= blockModels.length) continue;
      methodCount++;
      const rawModel = blockModels[blockIdx];
      const baseModel = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      const metrics = {
        rouge1: round(Number(mMethod[2]), 2),
        rouge2: round(Number(mMethod[3]), 2),
        rougeL: round(Number(mMethod[4]), 2),
        gptScore: round(Number(mMethod[6]), 2),
      };
      const score = round(Number(mMethod[5]), 2);

      if (method === 'Vanilla' || method === 'CoT' || method === 'RAG') {
        rows.push({ model: baseModel, setting: method, score, metrics });
      } else if (method === 'SFT') {
        rows.push({ model: `${rawModel} (DefGen SFT)`, score, metrics });
      } else if (method.startsWith('KHI-E')) {
        rows.push({ model: `${rawModel} (DefGen KHI-E)`, score, metrics });
      } else if (method.startsWith('KHI-T')) {
        rows.push({ model: baseModel, harness: 'KHI-T', score, metrics });
      }
    }

    // Table 4: Qwen-PLUS and DeepSeek-V3.2 (each followed by RAG, CoT, KHI-T (Ours)).
    let curT4: string | null = null;
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Qwen-PLUS|DeepSeek-V3\.2|RAG|CoT|KHI-T \(Ours\))\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      const lbl = cleanCell(m[1]);
      const metrics = {
        rouge1: round(Number(m[2]), 2),
        rouge2: round(Number(m[3]), 2),
        rougeL: round(Number(m[4]), 2),
        gptScore: round(Number(m[6]), 2),
      };
      const score = round(Number(m[5]), 2);
      if (lbl === 'Qwen-PLUS' || lbl === 'DeepSeek-V3.2') {
        curT4 = lbl;
        rows.push({ model: MODEL_MAP[lbl] ?? guardSnapshot(lbl), setting: 'Vanilla', score, metrics });
      } else if (curT4) {
        const baseModel = MODEL_MAP[curT4] ?? guardSnapshot(curT4);
        if (lbl === 'RAG' || lbl === 'CoT') {
          rows.push({ model: baseModel, setting: lbl, score, metrics });
        } else if (lbl.startsWith('KHI-T')) {
          rows.push({ model: baseModel, harness: 'KHI-T', score, metrics });
        }
      }
    }

    if (rows.length < 44) throw new Error(`defgen-bench: expected >=44 rows from Tables 3 and 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
