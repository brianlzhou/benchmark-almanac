import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.74.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2305.14303';

function normalizeLlm(raw: string): string {
  const s = raw.trim();
  // Section 5.1 and Footnotes 3-7 specify exact chat/instruct checkpoints and API snapshots.
  if (/^Llama-2-7B$/i.test(s)) return 'Llama-2-7B-Chat';
  if (/^Llama-2-13B$/i.test(s)) return 'Llama-2-13B-Chat';
  if (/^Llama-2-70B$/i.test(s)) return 'Llama-2-70B-Chat';
  if (/^Mistral-7B$/i.test(s)) return 'Mistral-7B-Instruct-v0.1';
  if (/^Vicuna-33b$/i.test(s)) return 'Vicuna-33B-v1.3';
  if (/^Lemur-70B$/i.test(s)) return 'Lemur-70B-Chat-v1';
  if (/^GPT-3\.5$/i.test(s)) return 'gpt-3.5-turbo-0613';
  if (/^GPT-4$/i.test(s)) return 'gpt-4-0613';
  return guardSnapshot(s);
}

export default {
  benchmark: 'qtsumm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from QTSumm (ACL Anthology 2023.emnlp-main.74, Table 4), licensed under CC BY 4.0.',
  parts: {
    oneShotA3cu: { name: '1-Shot A3CU', group: 'Prompting', unit: 'score', better: 'higher' },
    twoShotA3cu: { name: '2-Shot A3CU', group: 'Prompting', unit: 'score', better: 'higher' },
  },
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    tapasAcc: { name: 'TAPAS-Acc', unit: '%', better: 'higher' },
    avgLen: { name: 'Average Summary Length', unit: 'count' },
  },
  headline:
    'A3CU F-score (0 to 100 scale, the paper ranking indicator) on the full QTSumm test set in Table 4 of the QTSumm paper (EMNLP 2023), covering zero-shot LLMs and QTSumm-fine-tuned baselines with 1-shot and 2-shot LLM A3CU scores in parts. Excludes 200-sample REFACTOR subset ablations and Ground Truth. Higher is better.',
  aliases: {
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'Llama-2-70B-Chat': 'llama-2-chat-70b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'gpt-4-0613': 'gpt-4-jun-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Avg Len\s+BLEU\s+ROUGE-L\s+METEOR/i, /Table 4:\s*Automated evaluation results/i, 6000);
    interface RawEntry {
      model: string;
      nums: number[];
    }
    const entries: RawEntry[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      if (/w\.\s*R\s*E\s*FACTOR|Ground Truth/i.test(rawLine)) continue;
      // Match rows ending with 7 numeric columns: AvgLen BLEU ROUGE-L METEOR BERTScore TAPAS-Acc A3CU.
      const m = rawLine.match(
        /^\s*(?:(?:Text Generation|fine-tuning|Table-to-Text|LLM zero-shot|LLM 1-shot|LLM 2-shot)\s+)?(T5-large|Flan-T5-large|BART-large|ReasTAP|TAPEX|OmniTab|Llama-2-13B|Llama-2-7B|Mistral-7B|Vicuna-33b|Lemur-70B|Llama-2-70B|GPT-3\.5|GPT-4)\s+(?:–|T5|BART|Llama-1|Llama-2)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      entries.push({
        model: m[1],
        nums: [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]), Number(m[7]), Number(m[8])],
      });
    }
    // Order in Table 4 (excluding w. REFACTOR): 6 fine-tuned + 8 zero-shot + 8 one-shot + 7 two-shot = 29 entries.
    if (entries.length !== 29) throw new Error(`qtsumm: expected 29 non-REFACTOR entries, got ${entries.length}`);
    const ftEntries = entries.slice(0, 6);
    const zsEntries = entries.slice(6, 14);
    const oneShotByModel = new Map<string, number>();
    for (const e of entries.slice(14, 22)) oneShotByModel.set(normalizeLlm(e.model), e.nums[6]);
    const twoShotByModel = new Map<string, number>();
    for (const e of entries.slice(22, 29)) twoShotByModel.set(normalizeLlm(e.model), e.nums[6]);

    const rows: LeaderboardRow[] = [];
    for (const e of ftEntries) {
      const [avgLen, bleu, rougeL, meteor, bertScore, tapasAcc, a3cu] = e.nums;
      rows.push({
        model: `${e.model} +QTSumm-FT`,
        score: a3cu,
        metrics: { avgLen, bleu, rougeL, meteor, bertScore, tapasAcc },
      });
    }
    for (const e of zsEntries) {
      const model = normalizeLlm(e.model);
      const [avgLen, bleu, rougeL, meteor, bertScore, tapasAcc, a3cu] = e.nums;
      const metrics: Record<string, number> = { avgLen, bleu, rougeL, meteor, bertScore, tapasAcc };
      const os = oneShotByModel.get(model);
      const ts = twoShotByModel.get(model);
      if (os !== undefined) metrics.oneShotA3cu = os;
      if (ts !== undefined) metrics.twoShotA3cu = ts;
      rows.push({ model: guardSnapshot(model), score: a3cu, metrics });
    }
    if (rows.length !== 14) throw new Error(`qtsumm: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
