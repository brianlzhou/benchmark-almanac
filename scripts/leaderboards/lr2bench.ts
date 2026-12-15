import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.312.pdf';

// Exact checkpoints from Table 6 (Appendix E) of the LR2Bench paper.
// DeepSeek-R1 has no date stamp in Table 6, so guardSnapshot keeps it unmatched.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-08-06',
  'o1-mini': 'o1-mini-2024-09-12',
  'o1-preview': 'o1-preview-2024-09-12',
  'Gemini-2.0-flash': 'Gemini 2.0 Flash (Dec 2024)',
  'Gemini-2.0-flash-thinking': 'Gemini 2.0 Flash Thinking (Dec 2024 snapshot)',
  'Mistral-Large-Instruct-2411': 'Mistral Large 2 (Nov 2024)',
};

const TASK_KEYS = ['crossword', 'acrostic', 'logicPuzzle', 'cryptogram', 'sudoku', 'dropQuote'] as const;

function parseNum(tok: string): number {
  return Number(tok.replace(/,/g, ''));
}

function parseSixTasks(sec: string): Map<string, Record<string, number>> {
  const byModel = new Map<string, Record<string, number>>();
  // Table 3 has two 3-task horizontal blocks: (Crossword, Acrostic, Logic Puzzle) then (Cryptogram, Sudoku, Drop Quote)
  let block = -1;
  for (const line of sec.split(/\r?\n/)) {
    if (/Crossword\s+Acrostic\s+Logic Puzzle/.test(line)) {
      block = 0;
      continue;
    }
    if (/Cryptogram\s+Sudoku\s+Drop Quote/.test(line)) {
      block = 1;
      continue;
    }
    if (block < 0) continue;
    // Each row has model name followed by 3 blocks of 5 numbers (CR, S-Acc, EM, PM-0.5, # Tokens)
    const m = line.match(
      /^\s*([A-Za-z][A-Za-z0-9._-]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d,]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d,]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d,]+)\s*$/,
    );
    if (!m) continue;
    const label = cleanCell(m[1]);
    if (isRefRow(label)) continue;
    const rec = byModel.get(label) ?? {};
    const offset = block * 3;
    rec[TASK_KEYS[offset]] = Number(m[4]);
    rec[TASK_KEYS[offset + 1]] = Number(m[9]);
    rec[TASK_KEYS[offset + 2]] = Number(m[14]);
    byModel.set(label, rec);
  }
  return byModel;
}

const board: Leaderboard = {
  benchmark: 'lr2bench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.312/',
  feed: FEED,
  terms: 'Table 2 and Table 3 from the LR2Bench Findings of ACL 2025 paper (2025.findings-acl.312, ACL Anthology, CC BY 4.0).',
  headline: 'Average Exact Match (EM, %) across all six constraint satisfaction puzzle tasks from Table 2, with per-task EM in parts and CR, S-Acc, and PM-0.5 in stats.',
  parts: {
    crossword: 'Crossword',
    acrostic: 'Acrostic',
    logicPuzzle: 'Logic Puzzle',
    cryptogram: 'Cryptogram',
    sudoku: 'Sudoku',
    dropQuote: 'Drop Quote',
  },
  stats: {
    cr: { name: 'Completion Rate (CR)', unit: '%', better: 'higher' },
    sAcc: { name: 'Sub-task Accuracy (S-Acc)', unit: '%', better: 'higher' },
    pm05: { name: 'Partial Match (PM-0.5)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Model\s+CR\s+S-Acc\s+EM\s+PM-0\.5\s+# Tokens/, /Table 2:\s*Average performance/, 4500);
    const t3 = sliceBetween(text, /Crossword\s+Acrostic\s+Logic Puzzle/, /Table 3:\s*Performance/, 10000);
    const taskEm = parseSixTasks(t3);

    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      // Table 2 sits in the right column of a two-column page layout, so match from the model name onward
      const m = line.match(
        /\s{2,}((?:Llama|Mistral|Qwen|QwQ|DeepSeek|Gemini|GPT|o1)[A-Za-z0-9._-]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d,]+)\s*$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const cr = Number(m[2]);
      const sAcc = Number(m[3]);
      const em = Number(m[4]);
      const pm05 = Number(m[5]);
      const tokens = parseNum(m[6]);
      const parts = taskEm.get(label) ?? {};
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: em,
        tokens,
        metrics: {
          ...parts,
          cr,
          sAcc,
          pm05,
        },
      });
    }
    if (rows.length < 15) throw new Error(`lr2bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
