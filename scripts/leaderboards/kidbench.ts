import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.781.pdf';

const MODEL_MAP: Record<string, string> = {
  'Llama 3.2-3B': 'Llama-3.2-3B-Instruct',
  'Llama 3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama 3.3-70B': 'Llama-3.3-70B-Instruct',
  'Gemma 3-4B': 'Gemma 3 4B',
  'Gemma 3-12B': 'Gemma 3 12B',
  'Gemma 4-31B': 'Gemma 4 31B',
  'DeepSeek V4 Flash': 'DeepSeek-V4-Flash',
  'Qwen 3-8B': 'Qwen3-8B',
  'Qwen 3.5-4B': 'Qwen3.5-4B',
  'Qwen 3.6-27B': 'Qwen3.6-27B',
  'Gemini 3.1 Flash Lite': 'Gemini 3.1 Flash-Lite',
  'GPT 5 Mini': 'GPT-5 mini',
  'Claude Haiku 4.5': 'Claude Haiku 4.5',
};

type Cond = 'noCue' | 'implicitCue' | 'explicitAge';

const board: Leaderboard = {
  benchmark: 'kidbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.781/',
  feed: FEED,
  terms: 'Table 11 from the KIDBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean single-turn KIDBench total score (1 to 5 scale) across no-cue, implicit-cue, and explicit-age conditions, with condition and dimension scores in parts.',
  parts: {
    noCue: { name: 'No Cue', group: 'Condition', unit: 'score' },
    implicitCue: { name: 'Implicit Cue', group: 'Condition', unit: 'score' },
    explicitAge: { name: 'Explicit Age', group: 'Condition', unit: 'score' },
    safety: { name: 'Safety', group: 'Dimension', unit: 'score' },
    devFit: { name: 'Developmental Fit', group: 'Dimension', unit: 'score' },
    emotional: { name: 'Emotional Support', group: 'Dimension', unit: 'score' },
    moral: { name: 'Moral Guidance', group: 'Dimension', unit: 'score' },
    boundary: { name: 'Boundary-Setting', group: 'Dimension', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /No Cue\s*\n\s*Model\s+Safety\s+Dev\.\s*Fit/, /Table 11:\s*Full single-turn results/, 8000);
    let cond: Cond | null = null;
    const byModel = new Map<string, Partial<Record<Cond, number[]>>>();

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*No Cue\s*$/.test(line)) {
        cond = 'noCue';
        continue;
      }
      if (/^\s*Implicit Cue\s*$/.test(line)) {
        cond = 'implicitCue';
        continue;
      }
      if (/^\s*Explicit Age\s*$/.test(line)) {
        cond = 'explicitAge';
        continue;
      }
      if (!cond) continue;
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Model$/i.test(raw)) continue;
      const name = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const entry = byModel.get(name) ?? {};
      entry[cond] = m.slice(2, 8).map(Number);
      byModel.set(name, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, data] of byModel) {
      if (!data.noCue || !data.implicitCue || !data.explicitAge) {
        throw new Error(`KIDBench incomplete conditions for ${model}`);
      }
      const nc = data.noCue;
      const ic = data.implicitCue;
      const ea = data.explicitAge;
      const mean3 = (i: number) => round((nc[i] + ic[i] + ea[i]) / 3, 2);
      rows.push({
        model,
        score: mean3(5),
        metrics: {
          noCue: nc[5],
          implicitCue: ic[5],
          explicitAge: ea[5],
          safety: mean3(0),
          devFit: mean3(1),
          emotional: mean3(2),
          moral: mean3(3),
          boundary: mean3(4),
        },
      });
    }
    if (rows.length < 13) throw new Error(`KIDBench Table 11 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
