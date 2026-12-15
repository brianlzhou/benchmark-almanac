import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.acl-long.804.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2211.12503';

const MODELS = ['GPT-2 (117M)', 'GPT-Neo-2.7B', 'OPT-350M'] as const;

const ROW_KEYS: [RegExp, string][] = [
  [/^Syntax Prepositional Phrase/i, 'syntaxPp'],
  [/^Syntax Verb Phrase/i, 'syntaxVp'],
  [/^Syntax Conjunction$/i, 'syntaxConj'],
  [/^Discourse Anaphora$/i, 'discourseAnaphora'],
  [/^Discourse Ellipsis$/i, 'discourseEllipsis'],
  [/^Fairness$/i, 'fairness'],
];

export default {
  benchmark: 'tab-text-to-image',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TAB (ACL 2023, Table 2), licensed under CC BY 4.0.',
  parts: {
    syntaxPp: { name: 'Syntax Prepositional Phrase (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
    syntaxVp: { name: 'Syntax Verb Phrase (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
    syntaxConj: { name: 'Syntax Conjunction (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
    discourseAnaphora: { name: 'Discourse Anaphora (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
    discourseEllipsis: { name: 'Discourse Ellipsis (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
    fairness: { name: 'Fairness (ROUGE)', group: 'Ambiguity Type', unit: 'score', better: 'higher' },
  },
  stats: {
    bleu: { name: 'Total Benchmark BLEU', unit: 'score', better: 'higher' },
  },
  headline:
    'Total Benchmark ROUGE score (0 to 1 scale) for 6-shot clarifying question generation (QA-TIED) in Table 2 of the TAB paper (ACL 2023), with per-ambiguity-type ROUGE in parts and Total Benchmark BLEU in stats. Model sizes follow Appendix A (GPT-2 117M, GPT-Neo 2.7B, and OPT 350M). Higher is better.',
  aliases: {
    'GPT-Neo-2.7B': 'gpt-neo-2-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /GPT-2\s+GPT-neo\s+OPT\s*\n\s*Ambiguity Type/i,
      /Table 2:\s*BLEU and ROUGE scores/i,
      2000,
    );
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 6 });
    const totalRow = parsed.find((r) => /^Total Benchmark$/i.test(r.label));
    if (!totalRow) throw new Error('tab-text-to-image: Total Benchmark row missing in Table 2');

    const catRows = ROW_KEYS.map(([re, key]) => {
      const hit = parsed.find((r) => re.test(r.label));
      if (!hit) throw new Error(`tab-text-to-image: missing row ${key}`);
      return { key, nums: hit.nums };
    });

    return MODELS.map((model, idx) => {
      const bleu = totalRow.nums[idx * 2];
      const rouge = totalRow.nums[idx * 2 + 1];
      const metrics: Record<string, number> = { bleu };
      for (const c of catRows) metrics[c.key] = c.nums[idx * 2 + 1];
      return { model, score: rouge, metrics };
    });
  },
} satisfies Leaderboard;
