import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.943.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'DeepSeek-V3.2-Chat') return { model: 'DeepSeek-V3.2', setting: 'Non-thinking' };
  if (s === 'DeepSeek-V3.2-Reason') return { model: 'DeepSeek-V3.2', setting: 'Thinking' };
  const map: Record<string, string> = {
    'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
    'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
    'Mistral-7B-v0.3': 'Mistral-7B-Instruct-v0.3',
    'Mixtral-8x22B': 'Mixtral-8x22B-Instruct-v0.1',
    'Falcon3-7B': 'Falcon3-7B-Instruct',
    'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
    'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
    'Qwen2.5-14B': 'Qwen2.5-14B-Instruct',
    'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
    'Qwen2.5-72B-Chat': 'Qwen2.5-72B-Instruct',
    'Qwen2.5-32B-Chat': 'Qwen2.5-32B-Instruct',
    'Qwen2.5-14B-Chat': 'Qwen2.5-14B-Instruct',
    'Qwen2.5-7B-Chat': 'Qwen2.5-7B-Instruct',
    'Qwen3-Next-80B-A3B': 'Qwen3-Next-80B-A3B-Instruct',
    'GPT-5-mini': 'GPT-5 mini',
    'Qwen-turbo': 'Qwen-Turbo (snapshot unspecified)',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

function parseTable(section: string): { model: string; setting?: string; nums: number[] }[] {
  const out: { model: string; setting?: string; nums: number[] }[] = [];
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s()]+?)\s{2,}((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/);
    if (!m) continue;
    const raw = cleanCell(m[1]);
    if (!raw || isRefRow(raw) || /^Human/i.test(raw)) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== 12) continue;
    const { model, setting } = mapModel(raw);
    out.push({ model, setting, nums });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'clinicalmc',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.943/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the ClinicalMC Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall average clinical decision-making score (%) across 11 tasks on the primary 5,804-record English ClinicalMC benchmark (Table 3), with Chinese ClinicalMC average from Table 4 and key clinical sub-metrics in stats.',
  stats: {
    triageAcc: { name: 'Triage Accuracy', unit: '%', better: 'higher' },
    prelimDiagF1: { name: 'Preliminary Diagnosis F1', unit: '%', better: 'higher' },
    finalDiagF1: { name: 'Final Diagnosis F1', unit: '%', better: 'higher' },
    courseAssessIou: { name: 'Course Assessment IoU', unit: '%', better: 'higher' },
    chineseAvg: { name: 'Chinese Dataset Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const secEn = sliceBetween(text, /Table 3:\s*Experimental results on English data/, /Other Method[\s\S]{0,200}Human \(sampling\)/, 4500);
    const secZh = sliceBetween(text, /Table 4:\s*Experimental results on Chinese data/, /Other Method[\s\S]{0,200}Human \(sampling\)/, 4500);

    const enRows = parseTable(secEn);
    const zhRows = parseTable(secZh);
    const zhMap = new Map<string, number>();
    for (const r of zhRows) {
      zhMap.set(`${r.model}\t${r.setting ?? ''}`, r.nums[11]);
    }

    if (enRows.length < 21) throw new Error(`ClinicalMC Table 3 parse incomplete: ${enRows.length}`);
    return enRows.map((r) => {
      const zhAvg = zhMap.get(`${r.model}\t${r.setting ?? ''}`);
      return {
        model: r.model,
        ...(r.setting ? { setting: r.setting } : {}),
        score: r.nums[11],
        metrics: {
          triageAcc: r.nums[0],
          prelimDiagF1: r.nums[2],
          courseAssessIou: r.nums[7],
          finalDiagF1: r.nums[9],
          ...(zhAvg !== undefined ? { chineseAvg: zhAvg } : {}),
        },
      };
    });
  },
};

export default board;
