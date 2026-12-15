// RFC-Bench evaluates paragraph-level reference-free financial misinformation detection (Task 1) and comparative
// diagnosis (Task 2) across 14 open- and closed-source LLM configurations. Table 6 reports Accuracy, Precision,
// Recall, Macro-F1, MCC, and invalid output counts for both tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.492.pdf';

interface TaskMetrics {
  inv: number;
  acc: number;
  macroF1: number;
  mcc: number;
}

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const think = s.match(/^(.+?)\s+(?:\((Non-thinking|Thinking)\)|(Thinking))$/i);
  const base = think ? think[1].trim() : s;
  const setting = think
    ? /non-thinking/i.test(think[2] ?? '')
      ? 'No thinking'
      : 'Thinking'
    : undefined;
  let model = base;
  if (/^LLaMA\s+3\.1-8B$/i.test(base)) model = 'Llama-3.1-8B-Instruct';
  else if (/^LLaMA\s+3\.1-70B$/i.test(base)) model = 'Llama-3.1-70B-Instruct';
  else if (/^Qwen2\.5-72B$/i.test(base)) model = 'Qwen2.5-72B-Instruct';
  else if (/^GPT-5\s+Mini$/i.test(base)) model = 'GPT-5-mini';
  else if (/^DeepSeek-chat$/i.test(base)) model = guardSnapshot('DeepSeek-V3');
  else if (/^DeepSeek-reasoner$/i.test(base)) model = guardSnapshot('DeepSeek-R1');
  else model = guardSnapshot(base);
  return { model, setting };
}

function parseTaskBlock(section: string): Map<string, { model: string; setting?: string; m: TaskMetrics }> {
  const out = new Map<string, { model: string; setting?: string; m: TaskMetrics }>();
  const lines = section.split(/\r?\n/).map((l) => l.slice(55).trim()).filter(Boolean);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    // Single complete row: Model Inv Acc Pre Rec Macro MCC
    const single = line.match(
      /^([A-Za-z][A-Za-z0-9 .()-]+?)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)$/,
    );
    if (single) {
      const entry = mapModel(single[1]);
      out.set(`${entry.model}|${entry.setting ?? ''}`, {
        ...entry,
        m: {
          inv: Number(single[2]),
          acc: round(Number(single[3]) * 100, 2),
          macroF1: round(Number(single[6]) * 100, 2),
          mcc: Number(single[7]),
        },
      });
      i++;
      continue;
    }
    // Stacked two-row block from pdftotext: 2 labels followed by 12 standalone numbers (2 per column)
    if (
      i + 13 < lines.length &&
      /^[A-Za-z]/.test(lines[i]) &&
      /^[A-Za-z]/.test(lines[i + 1]) &&
      !/\d+\.\d+$/.test(lines[i]) &&
      !/\d+\.\d+$/.test(lines[i + 1])
    ) {
      const nums = lines.slice(i + 2, i + 14);
      if (nums.every((tok) => /^-?\d+(?:\.\d+)?$/.test(tok))) {
        for (const offset of [0, 1]) {
          const entry = mapModel(lines[i + offset]);
          out.set(`${entry.model}|${entry.setting ?? ''}`, {
            ...entry,
            m: {
              inv: Number(nums[0 + offset]),
              acc: round(Number(nums[2 + offset]) * 100, 2),
              macroF1: round(Number(nums[8 + offset]) * 100, 2),
              mcc: Number(nums[10 + offset]),
            },
          });
        }
        i += 14;
        continue;
      }
    }
    i++;
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'rfc-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.492/',
  feed: FEED,
  terms: 'Tables 5 and 6 from the RFC-Bench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 6 reports Task 1 (Reference-free Detection) and Task 2 (Comparative Diagnosis) accuracy separately across all 14 model configurations, so the headline is their unweighted mean.',
  parts: {
    task1Acc: { name: 'Task 1: Reference-free Detection', unit: '%' },
    task2Acc: { name: 'Task 2: Comparative Diagnosis', unit: '%' },
  },
  stats: {
    task1MacroF1: { name: 'Task 1 Macro-F1', unit: '%', better: 'higher' },
    task1Mcc: { name: 'Task 1 MCC', unit: 'score', better: 'higher' },
    task1Invalid: { name: 'Task 1 invalid outputs', unit: 'count', better: 'lower' },
    task2MacroF1: { name: 'Task 2 Macro-F1', unit: '%', better: 'higher' },
    task2Mcc: { name: 'Task 2 MCC', unit: 'score', better: 'higher' },
    task2Invalid: { name: 'Task 2 invalid outputs', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec1 = sliceBetween(
      text,
      /\(a\)\s*Task 1 performance comparison across models/,
      /\(b\)\s*Task 2 performance comparison across models/,
      5000,
    );
    const sec2 = sliceBetween(
      text,
      /\(b\)\s*Task 2 performance comparison across models/,
      /Table 6:\s*Performance comparison across models/,
      5000,
    );
    const t1 = parseTaskBlock(sec1);
    const t2 = parseTaskBlock(sec2);
    const rows: LeaderboardRow[] = [];
    for (const [key, r1] of t1.entries()) {
      const r2 = t2.get(key);
      if (!r2) continue;
      rows.push({
        model: r1.model,
        ...(r1.setting ? { setting: r1.setting } : {}),
        score: round((r1.m.acc + r2.m.acc) / 2, 2),
        metrics: {
          task1Acc: r1.m.acc,
          task2Acc: r2.m.acc,
          task1MacroF1: r1.m.macroF1,
          task1Mcc: r1.m.mcc,
          task1Invalid: r1.m.inv,
          task2MacroF1: r2.m.macroF1,
          task2Mcc: r2.m.mcc,
          task2Invalid: r2.m.inv,
        },
      });
    }
    if (rows.length < 14) throw new Error(`rfc-bench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
