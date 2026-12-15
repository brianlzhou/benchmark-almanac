import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

// Exact checkpoints from Table 11 of the paper
const MODEL_MAP: Record<string, string> = {
  'GPT-4-TURBO': 'gpt-4-turbo-2024-04-09',
  'GPT-4O': 'gpt-4o-2024-11-20',
  'O1-PREVIEW': 'o1-preview-2024-09-12',
  'CLAUDE-3.5-SONNET-V2': 'claude-3-5-sonnet-20241022',
  'GEMINI-2.0-FLASH': 'gemini-2.0-flash-exp',
  'LLAMA3.1-8B': 'Meta-Llama-3.1-8B-Instruct',
  'LLAMA3.1-70B': 'Meta-Llama-3.1-70B-Instruct',
  'GLM-4-9B': 'glm-4-9b-chat',
  'QWEN2.5-72B': 'Qwen2.5-72B-Instruct',
  'DEEPSEEK-V3': 'DeepSeek-V3 (snapshot unspecified)',
};

const round = (v: number) => Math.round(v * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'fiction-eval',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.1114/',
  feed: 'https://aclanthology.org/2025.findings-acl.1114.pdf',
  terms: 'Table 3 (with exact model checkpoints from Table 11) from the Fiction-Eval paper in Findings of ACL 2025 (CC BY 4.0).',
  headline: 'Mean Overall-Eval Pearson correlation with human ratings averaged across English and Chinese long-form fiction (Table 3), with per-language scores in parts.',
  aliases: {
    'gemini-2.0-flash-exp': 'gemini-2-0-flash-dec-2024',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
  },
  parts: {
    english: { name: 'English Fiction Overall-Eval r', unit: 'score' },
    chinese: { name: 'Chinese Fiction Overall-Eval r', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Macro-Eval\s+Meso-Eval\s+Micro-Eval\s+Overall-Eval/, /Table 3:\s*Pearson correlation/, 8000);
    const byModel = new Map<string, { en?: number; zh?: number }>();
    let lang: 'en' | 'zh' = 'en';
    for (const line of sec.split(/\r?\n/)) {
      if (/Chinese Fiction/i.test(line)) {
        lang = 'zh';
        continue;
      }
      const m = line.match(/^\s*(.+?)\s{2,}((?:-?\d+\.\d+\s+){15}-?\d+\.\d+)\s*$/);
      if (!m) continue;
      const collapsed = cleanCell(m[1]).replace(/[†‡]+/g, '').replace(/\s+/g, '').toUpperCase();
      if (!collapsed || isRefRow(collapsed)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      const model = MODEL_MAP[collapsed] ?? guardSnapshot(collapsed);
      if (!byModel.has(model)) byModel.set(model, {});
      byModel.get(model)![lang] = nums[15];
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, s] of byModel) {
      if (s.en === undefined || s.zh === undefined) continue;
      rows.push({
        model,
        score: round((s.en + s.zh) / 2),
        metrics: { english: s.en, chinese: s.zh },
      });
    }
    return rows;
  },
};

export default board;
