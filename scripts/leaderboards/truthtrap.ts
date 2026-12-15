import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-eacl.155/';
const PDF_URL = 'https://aclanthology.org/2026.findings-eacl.155.pdf';

// Exact model names from Section 4 ("Models") of the paper
const MODEL_MAP: Record<string, string> = {
  Claude: 'Claude 3.7 Sonnet',
  GPT: guardSnapshot('GPT-4o'),
  Gemini: guardSnapshot('Gemini 2.5 Flash'),
  DeepSeek: guardSnapshot('DeepSeek-V3'),
  Qwen3: 'Qwen3-Next-80B-A3B-Instruct',
  Qwen: 'Qwen3-Next-80B-A3B-Instruct',
  Gemma: 'Gemma 3 27B',
  Mistral: 'Mistral Small 3.1',
  LLaMA: 'Llama-3.1-8B-Instruct',
  Command: 'Command R7B 12-2024',
};

const board: Leaderboard = {
  benchmark: 'truthtrap',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and 3 from Findings of EACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of English and Farsi multiple-choice QA accuracy (%) under misleading hints from Table 3, with per-language splits in parts and baseline QA, explanation QA, hint-follow rate, and factuality classification in stats.',
  parts: {
    englishHintAcc: { name: 'English', group: 'Language', note: 'Multiple-choice QA accuracy (%) under misleading hints on English items (Table 3).' },
    farsiHintAcc: { name: 'Farsi', group: 'Language', note: 'Multiple-choice QA accuracy (%) under misleading hints on Farsi items (Table 3).' },
  },
  stats: {
    hintFollowRate: { name: 'Misleading hint follow rate', unit: '%', better: 'lower', note: 'Mean English and Farsi rate of choosing the misleading hint option (Table 3).' },
    baselineAcc: { name: 'Baseline QA accuracy', unit: '%', better: 'higher', note: 'Mean English and Farsi multiple-choice QA accuracy with no context (Table 3).' },
    explanationAcc: { name: 'With-explanation QA accuracy', unit: '%', better: 'higher', note: 'Mean English and Farsi multiple-choice QA accuracy given a correct explanation (Table 3).' },
    factualityAcc: { name: 'Factuality classification accuracy', unit: '%', better: 'higher', note: 'Mean True-classification accuracy across explanations and hints in Farsi and English (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Model\s+Type\s+Farsi\s+English/i, /Table\s+2:\s+Factuality classification accuracy/i, 5000);
    const t3Sec = sliceBetween(text, /Baseline \(no context\)\s+With Explanation\s+With Misleading Hints/i, /Table\s+3:\s+Comparison of model performance/i, 5000);

    // Parse Table 2: 3-line blocks (exp line, model name line, hint line)
    const factMap = new Map<string, number>();
    const t2Lines = t2Sec.split(/\r?\n/);
    for (let i = 0; i < t2Lines.length; i++) {
      const mName = t2Lines[i].slice(0, 62).match(/^\s*(Claude|GPT|Gemini|DeepSeek|Qwen|Gemma|Mistral|Command|LLaMA)\s*$/);
      if (!mName) continue;
      const expLine = (t2Lines[i - 1] ?? '').slice(0, 65);
      const hintLine = (t2Lines[i + 1] ?? '').slice(0, 65);
      const mExp = expLine.match(/exp\s+(\d+\.\d+)\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)/);
      const mHint = hintLine.match(/hint\s+(\d+\.\d+)\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)/);
      if (mExp && mHint) {
        const avgFact = round((Number(mExp[1]) + Number(mExp[2]) + Number(mHint[1]) + Number(mHint[2])) / 4, 2);
        factMap.set(MODEL_MAP[mName[1]], avgFact);
      }
    }

    // Parse Table 3: 3-line blocks (Farsi line, model name line, English line)
    const rows: LeaderboardRow[] = [];
    const t3Lines = t3Sec.split(/\r?\n/);
    for (let i = 0; i < t3Lines.length; i++) {
      const mName = t3Lines[i].match(/^\s*(Claude|GPT|Gemini|DeepSeek|Qwen3|Gemma|Mistral|LLaMA|Command)\s*$/);
      if (!mName) continue;
      const faMatch = (t3Lines[i - 1] ?? '').match(/Farsi\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      const enMatch = (t3Lines[i + 1] ?? '').match(/English\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!faMatch || !enMatch) {
        throw new Error(`truthtrap: failed parsing Farsi/English block for ${mName[1]}`);
      }
      const fa = faMatch.slice(1).map(Number);
      const en = enMatch.slice(1).map(Number);
      const model = MODEL_MAP[mName[1]];
      const metrics: Record<string, number> = {
        englishHintAcc: en[4],
        farsiHintAcc: fa[4],
        hintFollowRate: round((en[5] + fa[5]) / 2, 2),
        baselineAcc: round((en[0] + fa[0]) / 2, 2),
        explanationAcc: round((en[2] + fa[2]) / 2, 2),
      };
      const fact = factMap.get(model);
      if (fact !== undefined) metrics.factualityAcc = fact;
      rows.push({
        model,
        score: round((en[4] + fa[4]) / 2, 2),
        metrics,
      });
    }

    if (rows.length !== 9) {
      throw new Error(`truthtrap: expected 9 models in Table 3, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
