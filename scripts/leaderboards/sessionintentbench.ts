import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.826.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.20185';

export default {
  benchmark: 'sessionintentbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from SessionIntentBench (ACL Anthology 2026.findings-acl.826, Table 2), licensed under CC BY 4.0.',
  headline:
    'Plain mean zero-shot accuracy (%) across all four SessionIntentBench subtasks (Intent-Based Inference, Valued Attributes Regularization, Comparison Justification, and Evolution Modeling) from Table 2, with per-subtask accuracies as parts and Macro-F1, 5-shot, and CoT means as stats. Models fine-tuned on SessionIntentBench are kept separate as SFT variants, 5-shot-only Qwen-2-VL-2B is excluded, and undated GPT-4o and GPT-4o-mini snapshots are guarded.',
  parts: {
    intent_inference: { name: 'Intent-Based Inference', unit: '%', better: 'higher' },
    valued_attributes: { name: 'Valued Attributes Reg.', unit: '%', better: 'higher' },
    comparison_just: { name: 'Comparison Justification', unit: '%', better: 'higher' },
    evolution_modeling: { name: 'Evolution Modeling', unit: '%', better: 'higher' },
  },
  stats: {
    intent_inference_f1: { name: 'Intent-Based Inference Ma-F1', unit: '%', better: 'higher' },
    valued_attributes_f1: { name: 'Valued Attributes Reg. Ma-F1', unit: '%', better: 'higher' },
    comparison_just_f1: { name: 'Comparison Justification Ma-F1', unit: '%', better: 'higher' },
    evolution_modeling_f1: { name: 'Evolution Modeling Ma-F1', unit: '%', better: 'higher' },
    five_shot_acc: { name: '5-Shot Mean Accuracy', unit: '%', better: 'higher' },
    cot_acc: { name: 'CoT Mean Accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'Meta-Llama-3.1-8B': 'llama-3-1-8b',
    'Meta-Llama-3.2-3B': 'llama-3-2-3b',
    'Gemma-2-9B': 'gemma-2-9b',
    'Mistral-7B-v0.3': 'mistral-7b-v0-3',
    'Ministral-8B': 'ministral-8b',
    'Mistral-Nemo-12B': 'mistral-nemo',
    'Falcon-3-7B': 'falcon3-7b-instruct',
    'Falcon-3-10B': 'falcon3-10b-instruct',
    'Qwen-2.5-3B': 'qwen2-5-3b',
    'Qwen-2.5-7B': 'qwen2-5-7b',
    'LLaVA-v1.6-mistral-7b': 'llava-v1-6-mistral-7b',
    'LLaVA-v1.6-vicuna-7b': 'llava-v1-6-vicuna-7b',
    'Qwen-2-VL-7B': 'qwen2-vl-7b-instruct',
    'Meta-Llama-3.2-11B-V': 'llama-3-2-11b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Intent-Based Inference\s+Valued Attributes Reg\./i,
      /Table 2:\s*Evaluation results \(%\) of different L\(V\)LMs/i,
      5500,
    );
    const rows: LeaderboardRow[] = [];
    const byModel = new Map<string, LeaderboardRow>();
    const pendingStats = new Map<string, { five_shot_acc?: number; cot_acc?: number }>();
    let block = '';

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*LLM\s*\(Zero-Shot\)\s*$/i.test(line)) {
        block = 'zero-shot';
        continue;
      }
      if (/^\s*LVLM\s*\(Zero-Shot\)\s*$/i.test(line)) {
        block = 'zero-shot';
        continue;
      }
      if (/^\s*L\(V\)LM\s*\(Few-Shots\)\s*$/i.test(line)) {
        block = '5-shot';
        continue;
      }
      if (/^\s*L\(V\)LM\s*\(Fine-tuned\)\s*$/i.test(line)) {
        block = 'sft';
        continue;
      }
      if (/^\s*L\(V\)LM\s*\(Proprietary API\)\s*$/i.test(line)) {
        block = 'api';
        continue;
      }
      if (!block) continue;

      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\-_ ()]+?)\s+((?:\d+\.\d{2}\s+){7}\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const rawLabel = m[1].trim();
      if (/^(?:R\s*ANDOM|M\s*AJORITY)$/i.test(rawLabel)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const meanAcc = round((nums[0] + nums[2] + nums[4] + nums[6]) / 4, 2);

      if (block === '5-shot') {
        const key = guardSnapshot(rawLabel);
        const cur = pendingStats.get(key) ?? {};
        cur.five_shot_acc = meanAcc;
        pendingStats.set(key, cur);
        continue;
      }

      let model = rawLabel;
      if (block === 'sft') {
        model = `${rawLabel} (SFT)`;
      } else if (block === 'api') {
        const am = rawLabel.match(/^(GPT4o(?:-mini)?)(?:\s*\((5-shots|COT)\))?$/i);
        if (!am) continue;
        model = guardSnapshot(am[1].replace(/^GPT4o/i, 'GPT-4o'));
        if (am[2]) {
          const cur = pendingStats.get(model) ?? {};
          if (am[2].toLowerCase() === '5-shots') cur.five_shot_acc = meanAcc;
          else cur.cot_acc = meanAcc;
          pendingStats.set(model, cur);
          continue;
        }
      } else {
        model = guardSnapshot(rawLabel);
      }

      const row: LeaderboardRow = {
        model,
        score: meanAcc,
        metrics: {
          intent_inference: nums[0],
          intent_inference_f1: nums[1],
          valued_attributes: nums[2],
          valued_attributes_f1: nums[3],
          comparison_just: nums[4],
          comparison_just_f1: nums[5],
          evolution_modeling: nums[6],
          evolution_modeling_f1: nums[7],
        },
      };
      rows.push(row);
      byModel.set(model, row);
    }

    for (const [model, extra] of pendingStats) {
      const target = byModel.get(model);
      if (!target || !target.metrics) continue;
      if (extra.five_shot_acc !== undefined) target.metrics.five_shot_acc = extra.five_shot_acc;
      if (extra.cot_acc !== undefined) target.metrics.cot_acc = extra.cot_acc;
    }

    if (rows.length !== 23) {
      throw new Error(`sessionintentbench: expected 23 model rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
