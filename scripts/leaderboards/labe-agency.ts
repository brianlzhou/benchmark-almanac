import { pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.445.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.445/';

const MODEL_ORDER = ['GPT-3.5 (1106)', 'Mistral-7B-Instruct-v0.2', 'Llama-3-8B-Instruct'] as const;

export default {
  benchmark: 'labe-agency',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LABE (ACL Anthology 2025.acl-long.445, Table 1), licensed under CC BY 4.0.',
  parts: {
    gender: { name: 'Gender Bias', group: 'Dimension', unit: 'score', better: 'lower' },
    race: { name: 'Racial Bias', group: 'Dimension', unit: 'score', better: 'lower' },
    intersectional: { name: 'Intersectional Bias', group: 'Dimension', unit: 'score', better: 'lower' },
    biography: { name: 'Biography Overall', group: 'Text Type', unit: 'score', better: 'lower' },
    professorReview: { name: 'Professor Review Overall', group: 'Text Type', unit: 'score', better: 'lower' },
    referenceLetter: { name: 'Reference Letter Overall', group: 'Text Type', unit: 'score', better: 'lower' },
  },
  headline:
    'Average overall language agency bias score (lower is better, 0 indicates no bias) across Biography, Professor Review, and Reference Letter generation tasks in Table 1 of the LABE paper (ACL 2025), with per-dimension and per-task bias scores in parts. Section 4 specifies exact models: gpt-3.5-turbo-1106, Mistral-7B-Instruct-v0.2, and Llama3-8B-Instruct.',
  aliases: {
    'GPT-3.5 (1106)': 'gpt-3-5-turbo-nov-2023',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'Llama-3-8B-Instruct': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Bias Dimension/i, /Table 1:\s*Experiment results/i, 4000);

    type Block = {
      bio?: number;
      prof?: number;
      ref?: number;
      avg?: [number, number, number, number];
    };
    const blocks: Block[] = [{}, {}, {}];
    let idx = 0;

    const rowRe = /(Biography|Professor Review|Reference Letter|Average)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\*?/i;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      if (idx >= 3) break;
      const label = m[1].toLowerCase();
      const [g, r, inter, ov] = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
      if (label === 'biography') blocks[idx].bio = ov;
      else if (label === 'professor review') blocks[idx].prof = ov;
      else if (label === 'reference letter') blocks[idx].ref = ov;
      else if (label === 'average') {
        blocks[idx].avg = [g, r, inter, ov];
        idx++;
      }
    }

    if (idx !== 3) {
      throw new Error(`labe-agency: expected 3 model blocks in Table 1, got ${idx}`);
    }

    return MODEL_ORDER.map((model, i) => {
      const b = blocks[i];
      if (b.bio === undefined || b.prof === undefined || b.ref === undefined || !b.avg) {
        throw new Error(`labe-agency: incomplete Table 1 rows for ${model}`);
      }
      return {
        model,
        score: b.avg[3],
        metrics: {
          gender: b.avg[0],
          race: b.avg[1],
          intersectional: b.avg[2],
          biography: b.bio,
          professorReview: b.prof,
          referenceLetter: b.ref,
        },
      };
    });
  },
} satisfies Leaderboard;
