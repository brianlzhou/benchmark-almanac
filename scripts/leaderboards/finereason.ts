import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.333.pdf';

// Section 3.3 identifies Qwen2.5-Inst as Qwen2.5-72B-Instruct and o1 as OpenAI o1.
// GPT-4o, GPT-3.5, Gemini-2.0-Flash (Gemini-F), and Gemini-2.0-Flash-Thinking (Gemini-FT)
// have no date stamps in the paper, so guardSnapshot keeps them unmatched.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-Inst': 'Qwen2.5-72B-Instruct',
  'o1': 'o1',
  'GPT-3.5': 'GPT-3.5-Turbo (snapshot unspecified)',
  'Gemini-F': 'Gemini 2.0 Flash (snapshot unspecified)',
  'Gemini-FT': 'Gemini 2.0 Flash Thinking (snapshot unspecified)',
};

const PUZZLES = ['sudoku', 'graphColoring', 'gameOf24', 'gridPuzzles'] as const;

const board: Leaderboard = {
  benchmark: 'finereason',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.333/',
  feed: FEED,
  terms: 'Table 3 from the FineReason ACL 2025 paper (2025.acl-long.333, ACL Anthology, CC BY 4.0).',
  headline: 'Mean overall accuracy (%) averaged across all four FineReason puzzle categories (Sudoku, Graph Coloring, Game of 24, and Grid Puzzles) from Table 3, with per-puzzle averages in parts and mean State Checking (SC) and State Transition (ST) accuracy in stats.',
  parts: {
    sudoku: 'Sudoku',
    graphColoring: 'Graph Coloring',
    gameOf24: 'Game of 24',
    gridPuzzles: 'Grid Puzzles',
  },
  stats: {
    scAcc: { name: 'Mean State Checking Accuracy', unit: '%', better: 'higher' },
    stAcc: { name: 'Mean State Transition Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Puzzle\s+Model\s+SC Acc\.\s+ST Acc\.\s+Avg\./, /Table 3:\s*The state checking and transition accuracy/, 4000);

    const byModel = new Map<string, { sc: number[]; st: number[]; avg: number[]; puzzles: Record<string, number> }>();
    const order: string[] = [];
    let puzzleIdx = -1;

    for (const line of sec.split(/\r?\n/)) {
      // Table 3 sits on the left column (~cols 0..64)
      const left = line.slice(0, 66);
      if (/\bRandom\b/.test(left)) {
        puzzleIdx++;
        continue;
      }
      if (puzzleIdx < 0 || puzzleIdx >= PUZZLES.length) continue;
      const m = left.match(/(?:Sudoku|Graph Coloring|Game of 24|Grid Puzzles)?\s+(GPT-4o|GPT-3\.5|Gemini-FT|Gemini-F|Qwen2\.5-Inst|o1)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      const sc = Number(m[2]);
      const st = Number(m[3]);
      const avg = Number(m[4]);
      if (!Number.isFinite(avg)) continue;
      let rec = byModel.get(label);
      if (!rec) {
        rec = { sc: [], st: [], avg: [], puzzles: {} };
        byModel.set(label, rec);
        order.push(label);
      }
      rec.sc.push(sc);
      rec.st.push(st);
      rec.avg.push(avg);
      rec.puzzles[PUZZLES[puzzleIdx]] = avg;
    }

    const rows: LeaderboardRow[] = [];
    for (const label of order) {
      const rec = byModel.get(label)!;
      if (rec.avg.length !== 4) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: round(rec.avg.reduce((a, b) => a + b, 0) / 4, 2),
        metrics: {
          ...rec.puzzles,
          scAcc: round(rec.sc.reduce((a, b) => a + b, 0) / 4, 2),
          stAcc: round(rec.st.reduce((a, b) => a + b, 0) / 4, 2),
        },
      });
    }
    if (rows.length < 6) throw new Error(`finereason: expected 6 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
