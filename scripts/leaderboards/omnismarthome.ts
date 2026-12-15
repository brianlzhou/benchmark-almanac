import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemma4 12B': 'Gemma-4-12B-it',
  'MiniCPM-o-4.5 9B': 'MiniCPM-o 4.5',
  'Qwen2.5-Omni 7B': 'Qwen2.5-Omni-7B',
  'Qwen3-Omni-Instruct 30B-A3B': 'Qwen3-Omni-30B-A3B-Instruct',
  'Qwen3-Omni-Think 30B-A3B': 'Qwen3-Omni-30B-A3B-Thinking',
  'MiMo-V2.5 310B-A15B': 'MiMo-V2.5',
  'Gemini-3.1-Pro (Preview)': 'Gemini 3.1 Pro',
};

const board: Leaderboard = {
  benchmark: 'omnismarthome',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.32569',
  feed: 'https://arxiv.org/html/2609.32569',
  terms: 'Table 2 from the OmniSmartHome paper (arXiv:2609.32569, CC BY 4.0).',
  headline: 'Overall goal accuracy across five multimodal smart-home grounding types (speech, gesture, sound, space, and identity).',
  stats: {
    grounding: { name: 'All Grounding Accuracy', unit: '%' },
    speechGoal: { name: 'G0 Speech Goal', unit: '%' },
    gestureGoal: { name: 'G1 Gesture Goal', unit: '%' },
    soundGoal: { name: 'G2 Sound Goal', unit: '%' },
    spaceGoal: { name: 'G3 Space Goal', unit: '%' },
    identityGoal: { name: 'G4 Identity Goal', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.32569');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /OmniSmartHome/i.test(t.caption));
    if (!tbl) throw new Error('OmniSmartHome Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const gr = firstNum(r[1]);
      const goal = firstNum(r[2]);
      if (goal === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: goal,
        metrics: {
          ...(gr !== undefined ? { grounding: gr } : {}),
          ...(firstNum(r[4]) !== undefined ? { speechGoal: firstNum(r[4])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { gestureGoal: firstNum(r[6])! } : {}),
          ...(firstNum(r[8]) !== undefined ? { soundGoal: firstNum(r[8])! } : {}),
          ...(firstNum(r[10]) !== undefined ? { spaceGoal: firstNum(r[10])! } : {}),
          ...(firstNum(r[12]) !== undefined ? { identityGoal: firstNum(r[12])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
