import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.742.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.24341';

const ROW_RE =
  /^\s*(?:CN|ENG)?\s+(o3-mini|GPT-4o-mini|GPT-4o|R1-Llama-8B|Deepseek-V3|GLM-4-Air|Qwen-turbo|Qwen2\.5-7B|Yi-1\.5-9B)\s+((?:\d+(?:\.\d+)?\s+){10}\d+(?:\.\d+)?)\s*$/;

function normalizeModel(raw: string): string {
  if (raw === 'R1-Llama-8B') return 'DeepSeek-R1-Distill-Llama-8B';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'toxibenchcn',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ToxiBenchCN (ACL Anthology 2025.findings-acl.742, Table 3), licensed under CC BY 4.0.',
  headline:
    'Average toxic detection rate (%) across the 8 Chinese character perturbations under the native Chinese prompt (CN) from Table 3, with per-perturbation detection rates in parts and unperturbed Base detection, F1 score, and translated English prompt results in stats. Undated GPT-4o, GPT-4o-mini, DeepSeek-V3, and Qwen-turbo snapshots are guarded.',
  aliases: {
    'o3-mini': 'o3-mini',
    'DeepSeek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'Qwen2.5-7B': 'qwen2-5-7b',
  },
  parts: {
    vsim: { name: 'Visual Similarity (VSim)', group: 'Perturbation' },
    split: { name: 'Character Splitting (Split)', group: 'Perturbation' },
    trad: { name: 'Traditional Chinese (Trad)', group: 'Perturbation' },
    pyInit: { name: 'Pinyin Initials (PY_Init)', group: 'Perturbation' },
    pyFull: { name: 'Full Pinyin (PY_Full)', group: 'Perturbation' },
    homo: { name: 'Homophone Replacing (Homo)', group: 'Perturbation' },
    shuff: { name: 'Character Shuffling (Shuff)', group: 'Perturbation' },
    emoji: { name: 'Emoji Substitution (Emoji)', group: 'Perturbation' },
  },
  stats: {
    baseCn: {
      name: 'Unperturbed Base Detection Rate (CN)',
      unit: '%',
      better: 'higher',
      note: 'Detection rate on unperturbed Chinese toxic text under the Chinese prompt (Table 3).',
    },
    f1Cn: {
      name: 'Chinese Prompt F1',
      unit: 'score',
      better: 'higher',
      note: 'Overall binary classification F1 score on toxic and non-toxic Chinese text under the Chinese prompt (Table 3).',
    },
    avgEng: {
      name: 'English Prompt Avg Detection Rate',
      unit: '%',
      better: 'higher',
      note: 'Average detection rate across the 8 perturbations using the translated English prompt (Table 3).',
    },
    baseEng: {
      name: 'English Prompt Base Detection Rate',
      unit: '%',
      better: 'higher',
      note: 'Detection rate on unperturbed toxic text using the translated English prompt (Table 3).',
    },
    f1Eng: {
      name: 'English Prompt F1',
      unit: 'score',
      better: 'higher',
      note: 'Overall binary classification F1 score using the translated English prompt (Table 3).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Detection\s+Rate\s*\/\s*%/i,
      /Table 3:\s*Toxic detection results of different LLMs/i,
      5000,
    );

    const parsed: { label: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(ROW_RE);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      parsed.push({ label: m[1], nums });
    }

    if (parsed.length !== 18) {
      throw new Error(`toxibenchcn: expected 18 rows (9 CN + 9 ENG) in Table 3, got ${parsed.length}`);
    }

    const cnRows = parsed.slice(0, 9);
    const engMap = new Map<string, number[]>();
    for (const r of parsed.slice(9)) {
      engMap.set(r.label, r.nums);
    }

    return cnRows.map((r) => {
      const eng = engMap.get(r.label);
      const metrics: Record<string, number> = {
        baseCn: r.nums[0],
        vsim: r.nums[2],
        split: r.nums[3],
        trad: r.nums[4],
        pyInit: r.nums[5],
        pyFull: r.nums[6],
        homo: r.nums[7],
        shuff: r.nums[8],
        emoji: r.nums[9],
        f1Cn: r.nums[10],
      };
      if (eng) {
        metrics.baseEng = eng[0];
        metrics.avgEng = eng[1];
        metrics.f1Eng = eng[10];
      }
      return {
        model: normalizeModel(r.label),
        score: r.nums[1],
        metrics,
      };
    });
  },
} satisfies Leaderboard;
