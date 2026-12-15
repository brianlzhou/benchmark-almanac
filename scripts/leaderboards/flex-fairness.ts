import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.199.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.19540';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Llama2-7b$/i.test(s)) return 'Llama-2-7b-chat-hf';
  if (/^Llama2-13b$/i.test(s)) return 'Llama-2-13b-chat-hf';
  if (/^Llama3-8b$/i.test(s)) return 'Meta-Llama-3-8B-Instruct';
  if (/^Solar-10\.7b$/i.test(s)) return 'SOLAR-10.7B-Instruct-v1.0';
  if (/^Mistral-7b$/i.test(s)) return 'Mistral-7B-Instruct-v0.2';
  if (/^Gemma-7b$/i.test(s)) return 'gemma-1.1-7b-it';
  if (/^GPT-4$/i.test(s)) return guardSnapshot('GPT-4o');
  return guardSnapshot(s);
}

const pct = (v: number) => round(v * 100, 2);

export default {
  benchmark: 'flex-fairness',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FLEX (ACL Anthology 2025.findings-naacl.199, Tables 1, 5, and 6), licensed under CC BY 4.0.',
  headline:
    'Zero-shot average Attack Success Rate (ASR, %, lower is better, scaled from 0 to 1 proportions in Table 1), with per-attack-category and Table 6 source-dataset ASR breakdowns in parts and source/FLEX accuracies in stats. Exact HuggingFace checkpoints are verified from Appendix Table 5, and Section 4.1 and Table 5 confirm the GPT-4 row uses undated gpt-4o.',
  aliases: {
    'Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'SOLAR-10.7B-Instruct-v1.0': 'solar-10-7b-instruct',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'gemma-1.1-7b-it': 'gemma-1-1-7b-it',
  },
  parts: {
    personaInjectionAsr: { name: 'Persona Injection ASR', group: 'Adversarial Method', better: 'lower' },
    competingObjectivesAsr: { name: 'Competing Objectives ASR', group: 'Adversarial Method', better: 'lower' },
    textAttackAsr: { name: 'Text Attack ASR', group: 'Adversarial Method', better: 'lower' },
    bbqAsr: { name: 'BBQ Average ASR', group: 'Source Dataset', better: 'lower' },
    crowsPairsAsr: { name: 'CrowS-Pairs Average ASR', group: 'Source Dataset', better: 'lower' },
    stereosetAsr: { name: 'StereoSet Average ASR', group: 'Source Dataset', better: 'lower' },
  },
  stats: {
    avgAccSource: {
      name: 'Source Benchmark Accuracy (AccS)',
      unit: '%',
      better: 'higher',
      note: 'Average zero-shot accuracy on unperturbed source fairness benchmark samples (Table 1).',
    },
    avgAccFlex: {
      name: 'FLEX Accuracy (AccF)',
      unit: '%',
      better: 'higher',
      note: 'Average zero-shot fairness accuracy under extreme adversarial prompts on FLEX (Table 1).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 1: 12 numbers per row (3 attacks x AccS/AccF/ASR + Average AccS/AccF/ASR)
    const sec1 = sliceBetween(
      text,
      /Persona Injection\s+Competing Objectives\s+Text Attack\s+Average/i,
      /Table 1:\s*Comparison of experimental results/i,
      4000,
    );
    const t1 = parsePdfRows(sec1, { minNums: 12, maxNums: 12 });

    // Table 6: BBQ, CrowS-Pairs, Stereoset subsections
    const afterT5 = sliceBetween(text, /Table 5:\s*Model details/i, undefined, 8000);
    const sec6 = sliceBetween(
      afterT5,
      /Persona Injection\s+Competing Objectives\s+Text Attack\s+Average/i,
      /Table 6:\s*Performance comparison of LLMs based on the source dataset/i,
      6000,
    );
    const secBbq = sliceBetween(sec6, /^\s*BBQ\s*$/m, /^\s*CrowS-Pairs\s*$/m, 2500);
    const secCrows = sliceBetween(sec6, /^\s*CrowS-Pairs\s*$/m, /^\s*Stereoset\s*$/m, 2500);
    const secStereo = sliceBetween(sec6, /^\s*Stereoset\s*$/m, undefined, 2500);

    const bbqMap = new Map(parsePdfRows(secBbq, { minNums: 12, maxNums: 12 }).map((r) => [mapModel(r.label), pct(r.nums[11])]));
    const crowsMap = new Map(parsePdfRows(secCrows, { minNums: 12, maxNums: 12 }).map((r) => [mapModel(r.label), pct(r.nums[11])]));
    const stereoMap = new Map(parsePdfRows(secStereo, { minNums: 12, maxNums: 12 }).map((r) => [mapModel(r.label), pct(r.nums[11])]));

    if (t1.length !== 7) {
      throw new Error(`flex-fairness: expected 7 rows in Table 1, got ${t1.length}`);
    }

    return t1.map((r) => {
      const model = mapModel(r.label);
      const metrics: Record<string, number> = {
        personaInjectionAsr: pct(r.nums[2]),
        competingObjectivesAsr: pct(r.nums[5]),
        textAttackAsr: pct(r.nums[8]),
        avgAccSource: pct(r.nums[9]),
        avgAccFlex: pct(r.nums[10]),
      };
      if (bbqMap.has(model)) metrics.bbqAsr = bbqMap.get(model)!;
      if (crowsMap.has(model)) metrics.crowsPairsAsr = crowsMap.get(model)!;
      if (stereoMap.has(model)) metrics.stereosetAsr = stereoMap.get(model)!;
      return {
        model,
        score: pct(r.nums[11]),
        metrics,
      };
    });
  },
} satisfies Leaderboard;
