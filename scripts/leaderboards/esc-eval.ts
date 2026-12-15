import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.emnlp-main.883.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4': 'GPT-4 (snapshot unspecified)',
  ChatGPT: 'GPT-3.5-Turbo (snapshot unspecified)',
  'Chatglm3-6B': 'ChatGLM3-6B',
  'LLaMa3-8B-Instruct': 'Llama-3-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'esc-eval',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-main.883/',
  feed: FEED,
  terms: 'Table 2 from the ESC-Eval EMNLP 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean human evaluation Average score (0 to 100) averaged across English (EN) and Chinese (ZH) emotional support dialogues from Table 2, with per-language scores in parts.',
  parts: {
    enAverage: { name: 'English (EN) Human Average', unit: 'score' },
    zhAverage: { name: 'Chinese (ZH) Human Average', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Fluency\s+Expression\s+Empathy\s+Information/, /Table 2:\s*Human evaluation results/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const enMap = new Map<string, number>();
    const zhMap = new Map<string, number>();
    let seenSecondGpt4 = false;
    for (const r of parsed) {
      const label = r.label.replace(/^(?:Close|Open|Domain)\s+/i, '').trim();
      if (!label || isRefRow(label)) continue;
      if (label === 'GPT-4' && enMap.has('GPT-4')) seenSecondGpt4 = true;
      const avg = r.nums[7];
      if (!seenSecondGpt4) enMap.set(label, avg);
      else zhMap.set(label, avg);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, en] of enMap) {
      const zh = zhMap.get(raw);
      if (zh === undefined) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((en + zh) / 2, 2),
        metrics: { enAverage: en, zhAverage: zh },
      });
    }
    if (rows.length < 12) throw new Error('ESC-Eval Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
