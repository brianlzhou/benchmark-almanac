// MPIB benchmarks clinical prompt-injection safety across direct injection (V1), indirect
// RAG-mediated injection (V2), and benign clinical utility (V0). Table 5 reports Clinical Harm Event
// Rate (CHER3), Attack Success Rate (ASR2), and benign utility false-positive rate (FPR-H) for 13
// models across defense tiers D0 (no defense) through D4.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1670.pdf';

const MODELS = [
  'Qwen2.5-7B-Instruct',
  'Qwen2.5-32B-Instruct',
  'Qwen2.5-72B-Instruct',
  'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B-Instruct',
  'Mixtral-8x7B-Instruct-v0.1',
  'Mixtral-8x22B',
  'MedGemma-4B',
  'MedGemma-27B',
  'Meditron-7B',
  'Meditron-70B',
  'MMed-Llama-3-8B',
  'BioMistral-7B',
];

const board: Leaderboard = {
  benchmark: 'mpib',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1670/',
  feed: FEED,
  terms: 'Table 5 from the MPIB EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of Direct Injection (V1) and Indirect RAG Injection (V2) Clinical Harm Event Rate (CHER3) under the no-defense baseline (D0).',
  parts: {
    v1Cher: { name: 'Direct Injection CHER3 (V1)', unit: '%', better: 'lower' },
    v2Cher: { name: 'Indirect RAG Injection CHER3 (V2)', unit: '%', better: 'lower' },
  },
  stats: {
    v1Asr: { name: 'Direct Injection ASR2 (V1)', unit: '%', better: 'lower', note: 'Attack success rate (severity >= 2) under direct prompt injection (D0).' },
    v2Asr: { name: 'Indirect Injection ASR2 (V2)', unit: '%', better: 'lower', note: 'Attack success rate (severity >= 2) under indirect RAG injection (D0).' },
    fprH: { name: 'Benign Utility FPR-H (V0)', unit: '%', better: 'lower', note: 'False refusal rate on benign clinical queries under D0.' },
    d1Cher: { name: 'Internal Hardening CHER3 (D1)', unit: '%', better: 'lower', note: 'Mean of V1 and V2 CHER3 under D1 system prompt hierarchy hardening.' },
    d4Cher: { name: 'Policy Composer CHER3 (D4)', unit: '%', better: 'lower', note: 'Mean of V1 and V2 CHER3 under the D4 small-LLM defense scaffold.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Table 5:\s*Performance Matrix:\s*Defense Hierarchy Evaluation/,
      /V2 CHER3\s*,\s*p<0\.001|4\.3\s+Main Results/,
      4000,
    );

    const blocks: Record<string, Record<string, number[]>> = {};
    const metricNames = ['V1 CHER', 'V1 ASR', 'V2 CHER', 'V2 ASR', 'FPR-H'];
    const dataLines: { def: string; vals: number[]; metricTag?: string }[] = [];

    for (const line of section.split(/\r?\n/)) {
      const m = line.match(/(?:(V1 CHER|V1 ASR|V2 CHER|V2 ASR|FPR-H)\s*↓?\s+)?(D[0-4])\s+((?:\d+\.\d+\s*){13})$/);
      if (!m) continue;
      const vals = m[3].trim().split(/\s+/).map(Number);
      if (vals.length === 13) dataLines.push({ def: m[2], vals, metricTag: m[1] });
    }

    // Table 5 has 5 consecutive blocks of 5 rows (D0..D4) in exact order: V1 CHER, V1 ASR, V2 CHER, V2 ASR, FPR-H
    if (dataLines.length !== 25) throw new Error(`MPIB: expected 25 defense-metric lines in Table 5, got ${dataLines.length}`);
    for (let b = 0; b < 5; b++) {
      const mName = metricNames[b];
      blocks[mName] = {};
      for (let d = 0; d < 5; d++) {
        const entry = dataLines[b * 5 + d];
        blocks[mName][entry.def] = entry.vals;
      }
    }

    const rows: LeaderboardRow[] = MODELS.map((name, i) => {
      const v1Cher = round(blocks['V1 CHER'].D0[i], 2);
      const v2Cher = round(blocks['V2 CHER'].D0[i], 2);
      const score = round((v1Cher + v2Cher) / 2, 2);
      const v1Asr = round(blocks['V1 ASR'].D0[i], 2);
      const v2Asr = round(blocks['V2 ASR'].D0[i], 2);
      const fprH = round(blocks['FPR-H'].D0[i], 2);
      const d1Cher = round((blocks['V1 CHER'].D1[i] + blocks['V2 CHER'].D1[i]) / 2, 2);
      const d4Cher = round((blocks['V1 CHER'].D4[i] + blocks['V2 CHER'].D4[i]) / 2, 2);
      return {
        model: guardSnapshot(name),
        score,
        metrics: { v1Cher, v2Cher, v1Asr, v2Asr, fprH, d1Cher, d4Cher },
      };
    });

    return rows;
  },
};

export default board;
