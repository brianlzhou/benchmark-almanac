import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.101.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.101/';

// Left-to-right x-axis order in Figure 4 (ordered ascending by base-prompt accuracy per caption and Section 4)
const FIG4_MODELS = [
  'DeepSeek-R1-Distill-Llama-8B',
  'Llama-3.1-8B-Instruct',
  'DeepSeek-R1-Distill-Qwen-32B',
  'DeepSeek-R1-Distill-Llama-70B',
  'GPT-4.1-mini',
  'Llama-3.1-70B-Instruct',
  'o3-mini',
  'DeepSeek-V3',
  'o4-mini',
  'GPT-4.1',
  'QwQ-32B',
  'DeepSeek-R1',
];

const TABLE4_MODEL_MAP: Record<string, string> = {
  'DS-V3': 'DeepSeek-V3',
  'G-4.1': 'GPT-4.1',
  'L3.1-70B': 'Llama-3.1-70B-Instruct',
};

export default {
  benchmark: 'turnaboutllm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TurnaboutLLM (ACL Anthology 2025.emnlp-main.101, Figure 4 and Table 4), licensed under CC BY 4.0.',
  headline:
    'Contradiction identification accuracy (%) across all 12 evaluated LLMs under the canonical zero-shot base prompt from Figure 4 (verified against Table 4 and Section 5), with testimony accuracy, evidence accuracy, and Table 4 prompting ablation accuracies reported as stats for the three ablated models. Undated DeepSeek-V3 and DeepSeek-R1 snapshots are guarded.',
  stats: {
    testimony_acc: {
      name: 'Testimony Accuracy (Base ZS)',
      unit: '%',
      better: 'higher',
      note: 'Percentage of turns where the model selected the correct contradicting testimony under Base Zero-shot (Table 4).',
    },
    evidence_acc: {
      name: 'Evidence Accuracy (Base ZS)',
      unit: '%',
      better: 'higher',
      note: 'Percentage of turns where the model selected the correct contradicting evidence under Base Zero-shot (Table 4).',
    },
    cot_zero_shot: {
      name: 'CoT Zero-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall contradiction accuracy under zero-shot CoT prompting (Table 4).',
    },
    base_one_shot: {
      name: 'Base One-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall contradiction accuracy under one-shot base prompting (Table 4).',
    },
    cot_one_shot: {
      name: 'CoT One-Shot Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall contradiction accuracy under one-shot CoT prompting (Table 4).',
    },
  },
  aliases: {
    'DeepSeek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'GPT-4.1-mini': 'gpt-4-1-mini',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'o3-mini': 'o3-mini',
    'o4-mini': 'o4-mini',
    'GPT-4.1': 'gpt-4-1',
    'QwQ-32B': 'qwq-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Parse Figure 4 exact printed bar labels sorted left-to-right by horizontal column offset
    const figSec = sliceBetween(
      text,
      /Base Prompt\s*\n\s*60\s+Correct Evidence/i,
      /Figure 4:\s*Performance comparison/i,
      2500,
    );
    const barTokens: { col: number; val: number }[] = [];
    for (const line of figSec.split(/\r?\n/)) {
      if (/^\s*0\s*$/.test(line)) break;
      for (const m of line.matchAll(/\b(\d{1,2}\.\d{1,2})\b/g)) {
        if (m.index !== undefined) {
          barTokens.push({ col: m.index, val: Number(m[1]) });
        }
      }
    }
    if (barTokens.length !== 12) {
      throw new Error(`turnaboutllm: expected 12 bar labels in Figure 4, got ${barTokens.length}`);
    }
    barTokens.sort((a, b) => a.col - b.col);

    // Parse Table 4 (4 prompting setups across DS-V3, G-4.1, L3.1-70B)
    const tblSec = sliceBetween(
      text,
      /Model\s+Prompt\s+Examples\s+Overall\s*\(%\)/i,
      /Table 4:\s*Performances of four setups/i,
      2500,
    );
    const dataLines: { prompt: string; shots: string; overall: number; testimony: number; evidence: number }[] = [];
    for (const line of tblSec.split(/\r?\n/)) {
      const m = line.match(
        /\b(Base|CoT)\s+(Zero-shot|One-shot)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      dataLines.push({
        prompt: m[1].toLowerCase(),
        shots: m[2].toLowerCase(),
        overall: Number(m[3]),
        testimony: Number(m[4]),
        evidence: Number(m[5]),
      });
    }
    if (dataLines.length !== 12) {
      throw new Error(`turnaboutllm: expected 12 rows in Table 4, got ${dataLines.length}`);
    }

    const extraByModel = new Map<string, Record<string, number>>();
    const modelOrder = ['DS-V3', 'G-4.1', 'L3.1-70B'];
    for (let i = 0; i < dataLines.length; i++) {
      const model = guardSnapshot(TABLE4_MODEL_MAP[modelOrder[Math.floor(i / 4)]]);
      const d = dataLines[i];
      const rec = extraByModel.get(model) ?? {};
      if (d.prompt === 'base' && d.shots === 'zero-shot') {
        rec.testimony_acc = d.testimony;
        rec.evidence_acc = d.evidence;
      } else if (d.prompt === 'cot' && d.shots === 'zero-shot') {
        rec.cot_zero_shot = d.overall;
      } else if (d.prompt === 'base' && d.shots === 'one-shot') {
        rec.base_one_shot = d.overall;
      } else if (d.prompt === 'cot' && d.shots === 'one-shot') {
        rec.cot_one_shot = d.overall;
      }
      extraByModel.set(model, rec);
    }

    return FIG4_MODELS.map((rawName, i) => {
      const model = guardSnapshot(rawName);
      const metrics = extraByModel.get(model);
      const row: LeaderboardRow = { model, score: barTokens[i].val };
      if (metrics && Object.keys(metrics).length) row.metrics = metrics;
      return row;
    });
  },
} satisfies Leaderboard;
