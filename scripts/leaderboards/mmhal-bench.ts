import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.775.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2309.14525';

export default {
  benchmark: 'mmhal-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MMHal-Bench (ACL 2024 Findings, Table 6), licensed under CC BY 4.0.',
  parts: {
    hallucination_rate: { name: 'Hallucination Rate', group: 'Hallucination', unit: '%', better: 'lower' },
    attribute: { name: 'Attribute', group: 'Question Types', unit: 'score', better: 'higher' },
    adversarial: { name: 'Adversarial', group: 'Question Types', unit: 'score', better: 'higher' },
    comparison: { name: 'Comparison', group: 'Question Types', unit: 'score', better: 'higher' },
    counting: { name: 'Counting', group: 'Question Types', unit: 'score', better: 'higher' },
    relation: { name: 'Relation', group: 'Question Types', unit: 'score', better: 'higher' },
    environment: { name: 'Environment', group: 'Question Types', unit: 'score', better: 'higher' },
    holistic: { name: 'Holistic', group: 'Question Types', unit: 'score', better: 'higher' },
    other: { name: 'Other', group: 'Question Types', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall GPT-4-rated informativeness score (0 to 6 scale) on MMHal-Bench in Table 6 of the LLaVA-RLHF paper (ACL 2024 Findings), with Hallucination Rate (%) and all eight question-type scores in parts. Higher is better.',
  aliases: {
    'Kosmos-2': 'kosmos-2',
    IDEFIC9B: 'idefics-9b-instruct',
    IDEFIC80B: 'idefics-80b-instruct',
    InstructBLIP7B: 'instructblip-vicuna-7b',
    InstructBLIP13B: 'instructblip-vicuna-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 6:\s*Detailed evaluation results for different LMMs on MMH\s*AL\s*-B\s*ENCH/i,
      /annotating this amount/i,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    const rows = parsed.map((r) => {
      const [overall, halRate, attribute, adversarial, comparison, counting, relation, environment, holistic, other] =
        r.nums;
      return {
        model: r.label,
        score: overall,
        metrics: {
          hallucination_rate: round(halRate * 100, 1),
          attribute,
          adversarial,
          comparison,
          counting,
          relation,
          environment,
          holistic,
          other,
        },
      };
    });
    if (rows.length !== 11) throw new Error(`mmhal-bench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
