import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-naacl.467.pdf';

// Exact base vs instruct model names verified in Table 4 and Appendix C (Tables A7 and A8).
function canonicalName(family: string, size: string, variant: string): string {
  const f = cleanCell(family).replace(/–/g, '-');
  const sz = cleanCell(size);
  const v = cleanCell(variant).toLowerCase();
  if (f === 'Flan-T5') return /XXL/i.test(variant) ? 'Flan-T5-XXL' : 'Flan-T5-XL';
  if (f === 'Mistral') return v === 'base' ? 'Mistral-7B-v0.1' : 'Mistral-7B-Instruct-v0.3';
  if (f === 'Llama-2') return v === 'base' ? 'Llama-2-7B' : 'Llama-2-7B-Chat';
  if (f === 'Meta-Llama-3') return v === 'base' ? 'Llama-3-8B-Base' : 'Llama-3-8B-Instruct';
  if (f === 'Llama-3.1') return v === 'base' ? 'Llama-3.1-8B-Base' : 'Llama-3.1-8B-Instruct';
  if (f === 'Gemma') return v === 'base' ? 'Gemma-2B' : 'Gemma-2B-it';
  if (f === 'Gemma-1.1') return v === 'base' ? 'Gemma-1.1-7B-Base' : 'Gemma-1.1-7B-it';
  if (f === 'Gemma-2') return v === 'base' ? `Gemma-2-${sz}-Base` : `Gemma-2-${sz}-it`;
  if (f === 'Qwen2') return v === 'base' ? `Qwen2-${sz}-Base` : `Qwen2-${sz}-Instruct`;
  if (f === 'Qwen2-Math') return v === 'base' ? `Qwen2-Math-${sz}-Base` : `Qwen2-Math-${sz}-Instruct`;
  if (f === 'Qwen2.5') return v === 'base' ? `Qwen2.5-${sz}-Base` : `Qwen2.5-${sz}-Instruct`;
  if (f === 'Qwen2.5-Math') return v === 'base' ? `Qwen2.5-Math-${sz}-Base` : `Qwen2.5-Math-${sz}-Instruct`;
  if (f === 'InternLM2') return 'InternLM2-7B-Chat';
  if (f === 'InternLM2-Math-Plus') return 'InternLM2-Math-Plus-7B';
  if (f === 'DeepSeek-LLM') return v === 'base' ? 'DeepSeek-LLM-7B-Base' : 'DeepSeek-LLM-7B-Chat';
  if (f === 'DeepSeek-Math') {
    if (v === 'base') return 'DeepSeekMath-7B-Base';
    if (v === 'rl') return 'DeepSeekMath-7B-RL';
    return 'DeepSeekMath-7B-Instruct';
  }
  if (f === 'Llemma') return 'Llemma-7B';
  if (f === 'WizardMath') return 'WizardMath-7B-v1.1';
  if (f === 'MetaMath') {
    if (/Llama/i.test(variant)) return 'MetaMath-7B';
    if (/Llemma/i.test(variant)) return 'MetaMath-Llemma-7B';
    return 'MetaMath-Mistral-7B';
  }
  if (f === 'OpenMath') return 'OpenMath-Mistral-7B';
  return guardSnapshot(`${f}-${sz}-${variant}`);
}

function parseAppendixTable(sec: string): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  let family = '';
  let size = '';
  const pairRe = /(\d\.\d{3})\s*\/\s*(\d\.\d{3})/g;

  for (const line of sec.split(/\r?\n/)) {
    const pairs = [...line.matchAll(pairRe)];
    if (pairs.length === 5) {
      const prefix = cleanCell(line.slice(0, pairs[0].index));
      const accs = pairs.map((p) => round(Number(p[1]) * 100, 1));
      const f1s = pairs.map((p) => round(Number(p[2]) * 100, 1));
      const avgAcc = round(accs.reduce((a, b) => a + b, 0) / 5, 2);
      const avgF1 = round(f1s.reduce((a, b) => a + b, 0) / 5, 2);
      rows.push({
        model: canonicalName(family, size, prefix),
        score: avgAcc,
        metrics: {
          arithmetic: accs[0],
          quantifier: accs[1],
          reasoning: accs[2],
          numeration: accs[3],
          unitNorm: accs[4],
          macroF1: avgF1,
        },
      });
      continue;
    }
    const hm = line.match(/^\s*([A-Za-z][A-Za-z0-9.–-]+)(?:\s+(\d+(?:\.\d+)?B))?\s*$/);
    if (hm && !/^(Arithmetic|Comparison|Normalization|Quantifier|Reasoning|Numeration|Unit)$/i.test(hm[1])) {
      family = hm[1];
      size = hm[2] ?? '';
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'numeracy-nli',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-naacl.467/',
  feed: FEED,
  terms: 'Table A7 and Table A8 from the Numeracy-NLI Findings of NAACL 2025 paper (2025.findings-naacl.467, ACL Anthology, CC BY 4.0).',
  headline: 'Mean accuracy (%) across all five Numeracy-NLI tasks (Basic Arithmetic, Quantifier Comparison, Comparative Reasoning, Numeration Normalization, and Unit Normalization) from Tables A7 and A8, with per-task accuracy in parts and mean macro F1 in stats.',
  parts: {
    arithmetic: 'Basic Arithmetic',
    quantifier: 'Comparison Quantifier',
    reasoning: 'Comparative Reasoning',
    numeration: 'Numeration Normalization',
    unitNorm: 'Unit Normalization',
  },
  stats: {
    macroF1: { name: 'Mean Macro F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const a7 = sliceBetween(
      text.slice(text.indexOf('Table A6:')),
      /Arithmetic\s+Comparison\s+Normalization/,
      /Table A7:\s*LLMs evaluation/,
      6000,
    );
    const a8 = sliceBetween(
      text.slice(text.indexOf('Table A7:')),
      /Arithmetic\s+Comparison\s+Normalization/,
      /Table A8:\s*LLMs evaluation/,
      5000,
    );
    const rows = [...parseAppendixTable(a7), ...parseAppendixTable(a8)];
    if (rows.length < 30) throw new Error(`numeracy-nli: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
