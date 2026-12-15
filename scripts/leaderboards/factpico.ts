import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.459.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.11456';

const EVALUATORS = [
  'QAFactEval',
  'QuestEval',
  'AlignScore',
  'DAE',
  'GPT-4 (snapshot unspecified)',
  'Llama-2-7B-Chat',
  'Alpaca-7B',
  'Mistral-7B-Instruct-v0.1',
  'GPT-4 +PICO-R-Extract',
] as const;

export default {
  benchmark: 'factpico',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FactPICO (ACL 2024, Table 4), licensed under CC BY 4.0.',
  parts: {
    population: { name: 'Population (Spearman rho)', group: 'PICO Element', unit: 'score', better: 'higher' },
    intervention: { name: 'Intervention (Spearman rho)', group: 'PICO Element', unit: 'score', better: 'higher' },
    comparator: { name: 'Comparator (Spearman rho)', group: 'PICO Element', unit: 'score', better: 'higher' },
    outcome: { name: 'Outcome (Spearman rho)', group: 'PICO Element', unit: 'score', better: 'higher' },
    evidenceInference: {
      name: 'Evidence Inference (Spearman rho)',
      group: 'PICO Element',
      unit: 'score',
      better: 'higher',
    },
  },
  stats: {
    kendallTau: { name: "Average Kendall's tau-b", unit: 'score', better: 'higher' },
    pairwiseAcc: { name: 'Average Pairwise Accuracy (acceq)', unit: 'score', better: 'higher' },
  },
  headline:
    'Average Spearman rank correlation (rho) with expert human factuality ratings across PICO elements and Evidence Inference in Table 4 of the FactPICO paper (ACL 2024), with per-element Spearman correlations in parts and average Kendall tau-b and pairwise accuracy in stats. Llama-2 and Mistral checkpoints follow Appendix D.2. Higher is better.',
  aliases: {
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /QAFact\s+Quest\s+AlignS\s+DAE\s+GPT-4\s+Llama-2\s+Alpaca\s+Mistral\s+Extract/i,
      /Table 4:/i,
      3500,
    );

    const dataRows: { key: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:τb|ρ|acceq)?\s*(Pop\.|Inter\.|Comp\.|Out\.|Evd\.Inf|Avg\.)\s+((?:-?\d+\.\d+)(?:\s+-?\d+\.\d+){8})\s*$/,
      );
      if (!m) continue;
      dataRows.push({ key: m[1], nums: m[2].trim().split(/\s+/).map(Number) });
    }

    // 3 blocks (tau_b, rho, acc_eq) x 6 rows (Pop, Inter, Comp, Out, Evd.Inf, Avg) = 18 rows.
    if (dataRows.length !== 18) throw new Error(`factpico: expected 18 rows in Table 4, got ${dataRows.length}`);
    const tauAvg = dataRows[5].nums;
    const rhoPop = dataRows[6].nums;
    const rhoInter = dataRows[7].nums;
    const rhoComp = dataRows[8].nums;
    const rhoOut = dataRows[9].nums;
    const rhoEvd = dataRows[10].nums;
    const rhoAvg = dataRows[11].nums;
    const accAvg = dataRows[17].nums;

    return EVALUATORS.map((model, idx) => ({
      model,
      score: rhoAvg[idx],
      metrics: {
        population: rhoPop[idx],
        intervention: rhoInter[idx],
        comparator: rhoComp[idx],
        outcome: rhoOut[idx],
        evidenceInference: rhoEvd[idx],
        kendallTau: tauAvg[idx],
        pairwiseAcc: accAvg[idx],
      },
    }));
  },
} satisfies Leaderboard;
