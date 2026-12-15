import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2124.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-o3': 'o3',
  'Gemini-2.5': 'Gemini 2.5 Pro (snapshot unspecified)',
  'LLaMa-3.2-11B': 'Llama-3.2-11B-Vision-Instruct',
  'Llava-1.6-Mistral-7B': 'LLaVA-1.6-Mistral-7B',
  'Phi3.5-vision-instruct-8B': 'Phi-3.5-vision-instruct',
  'Qwen-2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen-2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen-2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'minds-eye',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2124/',
  feed: FEED,
  terms: "Table 2 from the Mind's Eye ACL 2026 paper (ACL Anthology, CC BY 4.0).",
  headline: 'The paper reports per-task accuracies across eight balanced tasks (100 items each) without an overall column, so this is the plain mean across all eight tasks.',
  parts: {
    vra: { name: 'VRA', group: 'Abstraction', note: 'Visual Relation Abstraction.' },
    hpe: { name: 'HPE', group: 'Abstraction', note: 'Hierarchical Pattern Equivalence.' },
    dsc: { name: 'DSC', group: 'Relation', note: 'Dynamic Structural Correspondence.' },
    vcs: { name: 'VCS', group: 'Relation', note: 'Visual Conceptual Slippage.' },
    ss: { name: 'SS', group: 'Relation', note: 'Symmetric Structures.' },
    mt: { name: 'MT', group: 'Transformation', note: 'Mental Transformation.' },
    pf: { name: 'PF', group: 'Transformation', note: 'Paper Folding.' },
    mc: { name: 'MC', group: 'Transformation', note: 'Mental Composition.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Abstraction\s+Relation\s+Transformation/, /Table 2:\s*Task-wise results of MLLMs/, 5000);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+((?:\d+(?:\.\d+)?(?:±\d+(?:\.\d+)?)?\s+){7}\d+(?:\.\d+)?(?:±\d+(?:\.\d+)?)?)\s*$/,
      );
      if (!m) continue;
      const rawLabel = cleanCell(m[1]).replace(/\s+-\s+/g, '-');
      if (!rawLabel || isRefRow(rawLabel) || /^Random\s+Choice$/i.test(rawLabel)) continue;
      const vals = m[2].trim().split(/\s+/).map((tok) => Number(tok.split('±')[0]));
      if (vals.length !== 8) continue;
      const model = MODEL_MAP[rawLabel] ?? guardSnapshot(rawLabel);
      rows.push({
        model,
        score: round(vals.reduce((a, b) => a + b, 0) / 8, 2),
        metrics: {
          vra: vals[0],
          hpe: vals[1],
          dsc: vals[2],
          vcs: vals[3],
          ss: vals[4],
          mt: vals[5],
          pf: vals[6],
          mc: vals[7],
        },
      });
    }
    return rows;
  },
};

export default board;
