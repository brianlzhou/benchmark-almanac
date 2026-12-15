import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.1869/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1869.pdf';

// Exact snapshots and quantization settings from Table 4 (Appendix B)
const MODEL_INFO: Record<string, { model: string; setting?: string; params?: number }> = {
  'GPT-4o': { model: 'GPT-4o (Nov 2024)' },
  'GPT-4o mini': { model: 'gpt-4o-mini-2024-07-18' },
  'LLaVA': { model: 'LLaVA-13B (Q4_0)', params: 13 },
  'DeepSeek-R1': { model: 'DeepSeek-R1 (Jan 2025)', params: 671 },
  'DeepSeek-Math': { model: 'DeepSeek-Math-7B-RL', setting: 'Q8_0', params: 7 },
  'Qwen-2.5': { model: 'Qwen2.5-14B', setting: 'Q8_0', params: 14 },
  'Qwen-2.5-Math': { model: 'Qwen2.5-Math-7B-Instruct', setting: 'Q8_0', params: 7 },
  'Llama3.1': { model: 'Llama-3.1-8B-Instruct', setting: 'Q8_0', params: 8 },
  'Gemma2': { model: 'Gemma 2 9B', setting: 'Q8_0', params: 9 },
  'Mistral': { model: guardSnapshot('Mistral-7B'), setting: 'Q8_0', params: 7 },
  'Claude-opus-4.6': { model: 'Claude Opus 4.6' },
};

const board: Leaderboard = {
  benchmark: 'pyramathbench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 1, 2, and 4 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean score (%) across all 10 text-only subtasks of PyraMathBench from Table 1, with per-subtask scores in parts and multimodal Table 2 scores in stats.',
  aliases: {
    'DeepSeek-R1 (Jan 2025)': 'deepseek-r1',
  },
  parts: {
    mwp: { name: 'Math Word Problem', group: 'Reasoning' },
    qa: { name: 'Question Abstraction', group: 'Understanding' },
    td: { name: 'Task Decomposition', group: 'Understanding' },
    mk: { name: 'Math Knowledge', group: 'Understanding' },
    arithmetic: { name: 'Arithmetic', group: 'Calculation' },
    es: { name: 'Equation Solving', group: 'Calculation' },
    sorting: { name: 'Sorting', group: 'Calculation' },
    fa: { name: 'Formula Application', group: 'Calculation' },
    nc: { name: 'Number Conversion', group: 'Numerical Parsing' },
    uc: { name: 'Unit Conversion', group: 'Numerical Parsing' },
  },
  stats: {
    vrp: { name: 'Visual Reasoning Problem', unit: '%', better: 'higher', note: 'Multimodal visual reasoning subtask score (Table 2).' },
    nr: { name: 'Numeral Recognition', unit: '%', better: 'higher', note: 'Multimodal numeral recognition subtask score (Table 2).' },
    vdq: { name: 'Visual Data Quantification', unit: '%', better: 'higher', note: 'Multimodal visual data quantification subtask score (Table 2).' },
    oc: { name: 'Object Counting', unit: '%', better: 'higher', note: 'Multimodal object counting subtask score (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Model\s+Size\s+MWP\s+QA\s+TD\s+MK\s+Arithmetic/i, /Table\s+1:\s+Main results of 11 LLMs/i, 6000);
    const t2Sec = sliceBetween(text, /Model\s+VRP\s+NR\s+VDQ\s+OC/i, /Table\s+2:\s+Results of 3 MLLMs/i, 3000);

    const p1 = new Map<string, number[]>();
    const p2 = new Map<string, number[]>();
    let inSecondHalf = false;

    for (const line of t1Sec.split(/\r?\n/)) {
      if (/Model\s+Size\s+ES\s+Sorting\s+FA\s+NC\s+UC/i.test(line)) {
        inSecondHalf = true;
        continue;
      }
      const m = line.match(
        /^\s*(GPT-4o mini|GPT-4o|LLaVA|DeepSeek-R1|DeepSeek-Math|Qwen-2\.5-Math|Qwen-2\.5|Llama3\.1|Gemma2|Mistral|Claude-opus-4\.6)\s+(?:-|\d+B)\s+(.+)$/,
      );
      if (!m) continue;
      const vals = [...m[2].matchAll(/(\d+(?:\.\d+)?)±\d+(?:\.\d+)?/g)].map((x) => Number(x[1]));
      if (vals.length !== 5) continue;
      if (!inSecondHalf) p1.set(m[1], vals);
      else p2.set(m[1], vals);
    }

    const mmMap = new Map<string, number[]>();
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.slice(0, 62).match(/^\s*(GPT-4o mini|GPT-4o|LLaVA)\s+(.+)$/);
      if (!m) continue;
      const vals = [...m[2].matchAll(/(\d+(?:\.\d+)?)±\d+(?:\.\d+)?/g)].map((x) => Number(x[1]));
      if (vals.length === 4) mmMap.set(m[1], vals);
    }

    const rows: LeaderboardRow[] = [];
    for (const [key, info] of Object.entries(MODEL_INFO)) {
      const v1 = p1.get(key);
      const v2 = p2.get(key);
      if (!v1 || !v2) {
        throw new Error(`pyramathbench: missing Table 1 data for ${key} (half1=${!!v1}, half2=${!!v2})`);
      }
      const all10 = [...v1, ...v2];
      const metrics: Record<string, number> = {
        mwp: v1[0],
        qa: v1[1],
        td: v1[2],
        mk: v1[3],
        arithmetic: v1[4],
        es: v2[0],
        sorting: v2[1],
        fa: v2[2],
        nc: v2[3],
        uc: v2[4],
      };
      const mm = mmMap.get(key);
      if (mm) {
        metrics.vrp = mm[0];
        metrics.nr = mm[1];
        metrics.vdq = mm[2];
        metrics.oc = mm[3];
      }
      rows.push({
        model: info.model,
        ...(info.setting ? { setting: info.setting } : {}),
        ...(info.params ? { params: info.params } : {}),
        score: round(all10.reduce((a, b) => a + b, 0) / 10, 2),
        metrics,
      });
    }

    if (rows.length !== 11) {
      throw new Error(`pyramathbench: expected 11 models in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
