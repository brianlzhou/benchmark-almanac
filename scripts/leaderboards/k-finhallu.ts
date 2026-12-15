import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.2053/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.2053.pdf';

function normModel(raw: string): string {
  const s = raw.trim();
  const map: Record<string, string> = {
    'kanana-2-30b-a3b': 'kanana-2-30b-a3b-instruct',
    'EXAONE-4.0-32B': 'EXAONE-4.0-32B',
    'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
    'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
    'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
    'Qwen3-8B': 'Qwen3-8B',
    'Qwen3-14B': 'Qwen3-14B',
    'Qwen3-32B': 'Qwen3-32B',
    'Qwen3.5-9B': 'Qwen3.5-9B',
    'Qwen3.6-27B': 'Qwen3.6-27B',
    'Qwen3.6-35B-A3B': 'Qwen3.6-35B-A3B',
    'GPT-5': 'GPT-5',
    'Qwen3-8B SFT': 'Qwen3-8B (K-FinHallu SFT)',
    'Qwen3-8B SFT-R': 'Qwen3-8B (K-FinHallu SFT-R)',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'k-finhallu',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 3, 4, 8, and 12 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Overall micro-average accuracy (%) on the four-class financial hallucination detection task (808 test samples) from Tables 4, 8, and 12, with per-class accuracies in parts and binary detection metrics from Table 3 in stats.',
  parts: {
    faithful: { name: 'Faithful', group: 'Class', note: 'Per-class accuracy (%) on Faithful dialogue turns (Tables 4 and 12).' },
    hallucination: { name: 'Hallucination', group: 'Class', note: 'Per-class accuracy (%) on Hallucinated dialogue turns (Tables 4 and 12).' },
    refusal: { name: 'Refusal', group: 'Class', note: 'Per-class accuracy (%) on Refusal (False + True) turns (Tables 4 and 12).' },
  },
  stats: {
    binaryAcc: { name: 'Binary detection accuracy', unit: '%', better: 'higher', note: 'Binary hallucination detection accuracy (Table 3).' },
    binaryF1: { name: 'Binary detection F1', unit: '%', better: 'higher', note: 'Binary hallucination detection F1 score (Table 3).' },
    falseRefusal: { name: 'False refusal accuracy', unit: '%', better: 'higher', note: 'Per-class accuracy on False Refusal turns (Table 8).' },
    trueRefusal: { name: 'True refusal accuracy', unit: '%', better: 'higher', note: 'Per-class accuracy on True Refusal turns (Table 8).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Sec = sliceBetween(text, /Model\s+Acc\.\s+Prec\.\s+Rec\.\s+F1/i, /Table\s+3:\s+Performance of evaluated LLMs on binary/i, 4500);
    const t8Sec = sliceBetween(text, /Model\s+Faithful\s+Hallucination\s+False Refusal\s+True Refusal\s+Overall/i, /Table\s+8:\s+Per-class accuracy on the four-class/i, 4500);
    const t12Sec = sliceBetween(text, /Table\s+11:\s+Binary detection accuracy/i, /Table\s+12:\s+Per-class accuracy of recent open-source/i, 6000);

    // Parse Table 3 (right side of two-column layout)
    const binMap = new Map<string, { acc: number; f1: number }>();
    for (const line of t3Sec.split(/\r?\n/)) {
      const right = line.length > 60 ? line.slice(60) : line;
      const m = right.match(/^\s*([A-Za-z0-9._-]+(?:\s+[A-Za-z0-9._-]+)?)\s{2,}(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s*$/);
      if (m) binMap.set(m[1].trim(), { acc: round(Number(m[2]) * 100, 1), f1: round(Number(m[5]) * 100, 1) });
    }

    // Parse Table 8 (full 14-model four-class table)
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const line of t8Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(kanana-2-30b-a3b|EXAONE-4\.0-32B|Llama-3\.1-8B|Llama-3\.1-70B|Llama-3\.3-70B|Qwen3-8B SFT-R|Qwen3-8B SFT|Qwen3-8B|Qwen3-14B|Qwen3-32B|GPT-4o|GPT-5|Gemini-2\.5-Flash|Gemini-2\.5-Pro)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      seen.add(raw);
      const falseRef = round(Number(m[4]) * 100, 1);
      const trueRef = round(Number(m[5]) * 100, 1);
      const metrics: Record<string, number> = {
        faithful: round(Number(m[2]) * 100, 1),
        hallucination: round(Number(m[3]) * 100, 1),
        refusal: round((falseRef + trueRef) / 2, 1),
        falseRefusal: falseRef,
        trueRefusal: trueRef,
      };
      const bin = binMap.get(raw);
      if (bin) {
        metrics.binaryAcc = bin.acc;
        metrics.binaryF1 = bin.f1;
      }
      rows.push({
        model: normModel(raw),
        score: round(Number(m[6]) * 100, 1),
        metrics,
      });
    }

    // Parse Table 12 for the 3 newly evaluated open-source Qwen3.5/3.6 models
    for (const line of t12Sec.split(/\r?\n/)) {
      const m = line.match(/(Qwen3\.5-9B|Qwen3\.6-27B|Qwen3\.6-35B-A3B)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)/);
      if (!m || seen.has(m[1])) continue;
      seen.add(m[1]);
      rows.push({
        model: normModel(m[1]),
        score: round(Number(m[5]) * 100, 1),
        metrics: {
          faithful: round(Number(m[2]) * 100, 1),
          hallucination: round(Number(m[3]) * 100, 1),
          refusal: round(Number(m[4]) * 100, 1),
        },
      });
    }

    if (rows.length !== 17) {
      throw new Error(`k-finhallu: expected 17 rows across Tables 8 and 12, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
