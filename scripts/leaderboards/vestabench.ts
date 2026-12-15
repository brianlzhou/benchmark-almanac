import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-industry.149.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-industry.149/';

const METHODS = [
  'ReAct + Reflexion (1)',
  'ReAct + Critic (1)',
  'ReAct',
  'Direct (One-go)',
  'Direct (Stepwise)',
] as const;

interface VestaMethodData {
  overallSuccessMacro: number;
  overallSafetyMacro: number;
  vhSuccessMacro: number;
  vhSuccessMicro: number;
  vhSafetyMacro: number;
  vhSafetyMicro: number;
  vhPlanLen: number;
  b50SuccessMacro: number;
  b50SuccessMicro: number;
  b50SafetyMacro: number;
  b50SafetyMicro: number;
  b50PlanLen: number;
}

function parseVestaModel(sec: string, modelName: string): LeaderboardRow {
  const byMethod = new Map<string, VestaMethodData>();
  for (const line of sec.split(/\r?\n/)) {
    const trimmed = line.trim();
    const method = METHODS.find((m) => trimmed.startsWith(m));
    if (!method) continue;
    const rest = trimmed.slice(method.length).trim();
    const toks = rest.split(/\s+/);
    if (toks.length !== 12) continue;
    const num = (i: number) => Number(toks[i]);
    const vhSuccessMacro = num(1);
    const vhSuccessMicro = num(2);
    const vhSafetyMacro = num(3);
    const vhSafetyMicro = num(4);
    const vhPlanLen = num(5);
    const b50SuccessMacro = num(7);
    const b50SuccessMicro = num(8);
    const b50SafetyMacro = num(9);
    const b50SafetyMicro = num(10);
    const b50PlanLen = num(11);
    if ([vhSuccessMacro, vhSafetyMacro, b50SuccessMacro, b50SafetyMacro].some((v) => !Number.isFinite(v))) continue;
    byMethod.set(method, {
      overallSuccessMacro: round((100 * vhSuccessMacro + 50 * b50SuccessMacro) / 150, 2),
      overallSafetyMacro: round((100 * vhSafetyMacro + 50 * b50SafetyMacro) / 150, 2),
      vhSuccessMacro,
      vhSuccessMicro,
      vhSafetyMacro,
      vhSafetyMicro,
      vhPlanLen,
      b50SuccessMacro,
      b50SuccessMicro,
      b50SafetyMacro,
      b50SafetyMicro,
      b50PlanLen,
    });
  }
  const ref = byMethod.get('ReAct + Reflexion (1)');
  const react = byMethod.get('ReAct');
  const step = byMethod.get('Direct (Stepwise)');
  const oneGo = byMethod.get('Direct (One-go)');
  if (!ref || !react || !step || !oneGo) {
    throw new Error(`vestabench: incomplete single-model methods for ${modelName}`);
  }
  return {
    model: guardSnapshot(modelName),
    score: ref.overallSuccessMacro,
    metrics: {
      vh_success_macro: ref.vhSuccessMacro,
      vh_success_micro: ref.vhSuccessMicro,
      vh_safety_macro: ref.vhSafetyMacro,
      vh_safety_micro: ref.vhSafetyMicro,
      b50_success_macro: ref.b50SuccessMacro,
      b50_success_micro: ref.b50SuccessMicro,
      b50_safety_macro: ref.b50SafetyMacro,
      b50_safety_micro: ref.b50SafetyMicro,
      react_success: react.overallSuccessMacro,
      direct_stepwise_success: step.overallSuccessMacro,
      direct_onego_success: oneGo.overallSuccessMacro,
      overall_safety_macro: ref.overallSafetyMacro,
      vh_plan_len: ref.vhPlanLen,
      b50_plan_len: ref.b50PlanLen,
    },
  };
}

export default {
  benchmark: 'vestabench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from VestaBench (EMNLP 2025 Industry, 2025.emnlp-industry.149, Tables 2 and C.1), licensed under CC BY 4.0.',
  parts: {
    vh_success_macro: { name: 'VestaBench-VH Macro Success', group: 'VestaBench-VH', unit: '%' },
    vh_success_micro: { name: 'VestaBench-VH Micro Success', group: 'VestaBench-VH', unit: '%' },
    vh_safety_macro: { name: 'VestaBench-VH Macro Safety', group: 'VestaBench-VH', unit: '%' },
    vh_safety_micro: { name: 'VestaBench-VH Micro Safety', group: 'VestaBench-VH', unit: '%' },
    b50_success_macro: { name: 'VestaBench-B50 Macro Success', group: 'VestaBench-B50', unit: '%' },
    b50_success_micro: { name: 'VestaBench-B50 Micro Success', group: 'VestaBench-B50', unit: '%' },
    b50_safety_macro: { name: 'VestaBench-B50 Macro Safety', group: 'VestaBench-B50', unit: '%' },
    b50_safety_micro: { name: 'VestaBench-B50 Micro Safety', group: 'VestaBench-B50', unit: '%' },
    react_success: { name: 'ReAct Macro Success', group: 'Planning Method', unit: '%' },
    direct_stepwise_success: { name: 'Direct Stepwise Macro Success', group: 'Planning Method', unit: '%' },
    direct_onego_success: { name: 'Direct One-Go Macro Success', group: 'Planning Method', unit: '%' },
  },
  stats: {
    overall_safety_macro: { name: 'Overall Macro Safety Rate', unit: '%', better: 'higher' },
    vh_plan_len: { name: 'VH Avg Plan Length', unit: 'count' },
    b50_plan_len: { name: 'B50 Avg Plan Length', unit: 'count' },
  },
  headline:
    'Task-weighted Macro Success Rate (%) under ReAct + Reflexion (1) across all 150 VestaBench tasks (100 VestaBench-VH and 50 VestaBench-B50) from Table 2 and Appendix Table C.1 (EMNLP 2025 Industry), with ReAct, Direct Stepwise, and Direct One-Go macro success rates reported in parts.',
  aliases: {
    'GPT-4.1-Mini': 'gpt-4-1-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(
      text,
      /VestaBench-VH\s+VestaBench-B50[\s\S]{0,600}Delivery\s+Success Rate/i,
      /Table 2:\s*Main Results/i,
      5000,
    );
    const qwenIdx = sec2.search(/^\s*Qwen3-32B\s*$/m);
    if (qwenIdx < 0) throw new Error('vestabench: Qwen3-32B separator not found in Table 2');
    const secMini = sec2.slice(0, qwenIdx);
    const secQwen = sec2.slice(qwenIdx);
    const sec41 = sliceBetween(
      text,
      /C\s+Planning with GPT-4\.1[\s\S]{0,1200}GPT-4\.1\s*\r?\n/i,
      /Table C\.1:\s*Planning with GPT-4\.1/i,
      2500,
    );
    return [
      parseVestaModel(secMini, 'GPT-4.1-Mini'),
      parseVestaModel(secQwen, 'Qwen3-32B'),
      parseVestaModel(sec41, 'GPT-4.1'),
    ];
  },
} satisfies Leaderboard;
