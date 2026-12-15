import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.885.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.emnlp-main.885/';

export default {
  benchmark: 'brainteaser',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from BRAINTEASER (ACL Anthology 2023.emnlp-main.885, Table 4), licensed under CC BY 4.0.',
  parts: {
    sentenceOverall: { name: 'Sentence Puzzle Overall', group: 'Subtask', unit: '%', better: 'higher' },
    wordOverall: { name: 'Word Puzzle Overall', group: 'Subtask', unit: '%', better: 'higher' },
    sentenceGroupAll: { name: 'Sentence Puzzle Group (Ori+Sem+Con)', group: 'Group-Based', unit: '%', better: 'higher' },
    wordGroupAll: { name: 'Word Puzzle Group (Ori+Sem+Con)', group: 'Group-Based', unit: '%', better: 'higher' },
  },
  headline:
    'Mean zero-shot overall accuracy (%) averaged across the Sentence Puzzle and Word Puzzle subtasks in Table 4 of the BRAINTEASER paper (ACL Anthology 2023.emnlp-main.885), with per-subtask overall and group-based accuracy in parts. Higher is better. Random and Human rows are excluded, and undated ChatGPT is guarded.',
  aliases: {
    'FlanT5(780M)': 'flan-t5-large',
    'FlanT5(11B)': 'flan-t5-xxl',
    'RoBERTa-L': 'roberta-large',
    'T0PP(11B)': 't0pp',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 4:\s*Main zero-shot results/i, /Table 5:/i, 4500);
    const sent = new Map<string, { overall: number; grp: number }>();
    const word = new Map<string, { overall: number; grp: number }>();
    let block: 'sent' | 'word' | null = null;
    const rowRe =
      /(?:Instruction|Commonsense)?\s*(FlanT5\([^)]+\)|T0P{0,2}\(11B\)|ChatGPT|RoBERTa-L(?:\(CSKG\))?|CAR)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      if (/Sentence Puzzle/i.test(line)) {
        block = 'sent';
        continue;
      }
      if (/Word Puzzle/i.test(line)) {
        block = 'word';
        continue;
      }
      if (!block) continue;
      const m = line.match(rowRe);
      if (!m) continue;
      const name = cleanCell(m[1]);
      const grp = Number(m[6]);
      const overall = Number(m[7]);
      if (block === 'sent') sent.set(name, { overall, grp });
      else word.set(name, { overall, grp });
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, s] of sent) {
      const w = word.get(raw);
      if (!w) continue;
      const normalized = /^ChatGPT$/i.test(raw) ? 'GPT-3.5-Turbo' : raw;
      const model = raw === 'RoBERTa-L(CSKG)' ? 'RoBERTa-Large+CSKG' : guardSnapshot(normalized);
      rows.push({
        model,
        score: round((s.overall + w.overall) / 2, 2),
        metrics: {
          sentenceOverall: s.overall,
          wordOverall: w.overall,
          sentenceGroupAll: s.grp,
          wordGroupAll: w.grp,
        },
      });
    }
    if (rows.length < 9) throw new Error(`brainteaser: expected >=9 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
