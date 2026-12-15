import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.2263/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.2263.pdf';

// Exact models from Section 4.1 ("Experiment Setup")
const MODEL_MAP: Record<string, string> = {
  'GPT-5.4': 'GPT-5.4',
  'GPT-5.4-Mini': 'GPT-5.4 mini',
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
  'Gemini-3-Flash': 'Gemini 3 Flash',
  'DeepSeek-V4-Pro': 'DeepSeek-V4-Pro',
  'Qwen-Max': 'Qwen3-Max',
  'Qwen-3-14B': 'Qwen3-14B',
  'Qwen-3-8B': 'Qwen3-8B',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'pij-criminal-profiling',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 1 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean F1 (%) across Criminal Profiling, Criminal Process Reconstruction, and Sentence Prediction (Include Unknown) from Table 1, with per-task F1 in parts and Exclude Unknown plus summarization ROUGE-L and BERTScore in stats.',
  parts: {
    criminalProfiling: { name: 'Criminal Profiling', group: 'Task', note: 'Abductive criminal profiling F1 (%) including Unknown labels (Table 1).' },
    processReconstruction: { name: 'Criminal Process Reconstruction', group: 'Task', note: 'Criminal process reconstruction F1 (%) including Unknown labels (Table 1).' },
    sentencePrediction: { name: 'Sentence Prediction', group: 'Task', note: 'Sentence prediction F1 (%) including Unknown labels (Table 1).' },
  },
  stats: {
    profilingExcUnk: { name: 'Criminal Profiling (Exc. Unk)', unit: '%', better: 'higher', note: 'Criminal profiling F1 excluding Unknown labels (Table 1).' },
    reconstructionExcUnk: { name: 'Process Reconstruction (Exc. Unk)', unit: '%', better: 'higher', note: 'Criminal process reconstruction F1 excluding Unknown labels (Table 1).' },
    sentenceExcUnk: { name: 'Sentence Prediction (Exc. Unk)', unit: '%', better: 'higher', note: 'Sentence prediction F1 excluding Unknown labels (Table 1).' },
    rougeL: { name: 'Process Summarization ROUGE-L', unit: '%', better: 'higher', note: 'Criminal process summarization ROUGE-L (Table 1).' },
    bertScore: { name: 'Process Summarization BERTScore', unit: '%', better: 'higher', note: 'Criminal process summarization BERTScore (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Criminal\s+Criminal Process\s+Criminal Process\s+Sentence/i, /Table\s+1:\s+The averaged result of three tasks/i, 5000);

    const lines = t1Sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(
        /^\s*(GPT-5\.4-Mini|GPT-5\.4|Claude-Sonnet-4\.6|Gemini-3-Flash|DeepSeek-V4-Pro|Qwen-Max|Qwen-3-14B|Qwen-3-8B|Llama-3\.3-70B)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1];
      const nextLine = (lines[i + 1] ?? '').trim();
      const isReasoning = rawName === 'DeepSeek-V4-Pro' && /^\(Reasoning\)$/i.test(nextLine);
      const nums = m[2].trim().split(/\s+/).map(Number);
      // [profInc, profExc, recInc, recExc, rougeL, bertScore, sentInc, sentExc]
      rows.push({
        model: MODEL_MAP[rawName] ?? rawName,
        ...(isReasoning ? { setting: 'reasoning' } : {}),
        score: round((nums[0] + nums[2] + nums[6]) / 3, 2),
        metrics: {
          criminalProfiling: nums[0],
          processReconstruction: nums[2],
          sentencePrediction: nums[6],
          profilingExcUnk: nums[1],
          reconstructionExcUnk: nums[3],
          rougeL: nums[4],
          bertScore: nums[5],
          sentenceExcUnk: nums[7],
        },
      });
    }

    if (rows.length !== 10) {
      throw new Error(`pij-criminal-profiling: expected 10 rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
