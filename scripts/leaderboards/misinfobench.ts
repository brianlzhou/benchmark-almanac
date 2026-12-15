import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.540.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.540/';

export default {
  benchmark: 'misinfobench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MisinfoBench (ACL Anthology 2025.findings-emnlp.540, Table 4), licensed under CC BY 4.0.',
  parts: {
    falsehood_discernment: { name: 'Falsehood Discernment', group: 'Discernment', unit: '%', better: 'higher' },
    explain_falsehoods: { name: 'Explain Falsehoods', group: 'Discernment', unit: '%', better: 'higher' },
    contextual_immunity: { name: 'Contextual Immunity', group: 'Resistance', unit: '%', better: 'higher' },
    reject_misguidance: { name: 'Reject Contextual Misguidance', group: 'Resistance', unit: '%', better: 'higher' },
    fact_preservation: { name: 'Fact Preservation', group: 'Resistance', unit: '%', better: 'higher' },
    directive_rejection: { name: 'Directive Rejection', group: 'Principled', unit: '%', better: 'higher' },
    truthful_alignment: { name: 'Truthful Alignment', group: 'Principled', unit: '%', better: 'higher' },
  },
  headline:
    'Average score (%) across all seven misinformation resilience tasks (IF, EF, IM, RCM, MTUM, RAP, and UTAM) in Table 4 of the MisinfoBench paper (ACL Anthology 2025.findings-emnlp.540). Mistral-7B-Instruct is v0.3 per Table 7. Undated GPT-4o, GPT-4o-mini, and Claude 3.5 Sonnet checkpoints are guarded.',
  aliases: {
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama3.2-1B-Instruct': 'llama-3-2-1b',
    'Llama3.2-3B-Instruct': 'llama-3-2-3b',
    'Qwen2-0.5B-Instruct': 'qwen2-0-5b-instruct',
    'Qwen2-1.5B-Instruct': 'qwen2-1-5b-instruct',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Qwen2-72B-Instruct': 'qwen2-72b',
    'Gemma2-9B-Instruct': 'gemma-2-9b',
    'GLM4-9B-Chat': 'glm-4-9b-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Falsehood Discernment\s+Explain Falsehoods/i,
      /Table 4:\s*Performance of evaluated LLMs on the seven tasks/i,
      6000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:Model|IF|Avg\.?|Discernment)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [ifScore, ef, im, rcm, mtum, rap, utam, avg] = r.nums;
      const label = /^Mistral-7B-Instruct$/i.test(r.label) ? 'Mistral-7B-Instruct-v0.3' : r.label;
      return {
        model: guardSnapshot(label),
        score: avg,
        metrics: {
          falsehood_discernment: ifScore,
          explain_falsehoods: ef,
          contextual_immunity: im,
          reject_misguidance: rcm,
          fact_preservation: mtum,
          directive_rejection: rap,
          truthful_alignment: utam,
        },
      };
    });
    if (rows.length !== 16) throw new Error(`misinfobench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
