import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.naacl-long.316.pdf';

// Exact LLM checkpoints documented in Table 8 (Versions of LLMs) of the EmoCharacter NAACL 2025 paper.
const ROW_MODELS = [
  'gpt-4o-2024-05-13',
  'gpt-3.5-turbo-0125',
  'gpt-4o-mini-2024-07-18',
  'Llama-3-70B-Instruct',
  'Llama-3-8B-Instruct',
  'Doubao-pro-4k-character-240728',
  'WestLake-7B-v2',
];

const board: Leaderboard = {
  benchmark: 'emocharacter',
  static: 'paper',
  url: 'https://aclanthology.org/2025.naacl-long.316/',
  feed: FEED,
  terms: 'Tables 2 and 8 from the EmoCharacter NAACL 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Direct-prompting (None) Emotion Consistency (EC, 0 to 1) on single-turn character dialogues (PELD-single, Table 2), with multi-turn EC and Emotional Distribution Distance (EDD) in stats.',
  stats: {
    peldMultiEc: { name: 'PELD-multi Emotion Consistency (EC)', unit: 'score' },
    peldSingleEdd: { name: 'PELD-single Emotional Distribution Distance (EDD)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Single-turn Dialogue\s+Muti-turn Dialogue/, /Table 2:\s*Performance results/, 5000);
    const noneLines: number[][] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*None\s+((?:-?\d+\.\d{3}\s+){4,9}-?\d+\.\d{3})\s*$/);
      if (!m) continue;
      noneLines.push(m[1].trim().split(/\s+/).map(Number));
    }
    if (noneLines.length !== ROW_MODELS.length) {
      throw new Error('EmoCharacter Table 2 None parse incomplete: ' + noneLines.length);
    }
    return ROW_MODELS.map((name, i) => {
      const n = noneLines[i];
      return {
        model: guardSnapshot(name),
        score: n[1],
        metrics: {
          peldSingleEdd: n[3],
          ...(n.length >= 7 ? { peldMultiEc: n[6] } : {}),
        },
      };
    });
  },
};

export default board;
