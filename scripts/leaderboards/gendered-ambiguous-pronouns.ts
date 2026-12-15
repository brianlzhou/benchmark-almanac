// Gendered Ambiguous Pronouns (GAP) evaluates pronoun coreference resolution on 4,000 Wikipedia
// test pairs balanced across masculine and feminine pronouns. Table 10 reports the official GAP
// challenge test-set baselines: the neural coreference resolver of Lee et al. (2017) and the
// authors' syntactic Parallelism baseline in snippet-context and page-context (URL) settings.
// Overall F1 (%) is the headline, Masculine and Feminine F1 are kept in parts, and the F/M bias
// ratio is stored as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/Q18-1042.pdf';

const board: Leaderboard = {
  benchmark: 'gendered-ambiguous-pronouns',
  static: 'paper',
  url: 'https://aclanthology.org/Q18-1042/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/Q18-1042/.',
  parts: {
    masculine: { name: 'Masculine F1', group: 'Pronoun gender', unit: '%' },
    feminine: { name: 'Feminine F1', group: 'Pronoun gender', unit: '%' },
  },
  stats: {
    bias: { name: 'Gender bias ratio (F/M)', unit: 'score', note: 'Ratio of feminine F1 to masculine F1 (1.0 indicates gender parity).' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 10: Baselines on the GAP challenge test set.')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /\bM\s+F\s+B\s+O\b/.test(l));
    if (hi < 0) throw new Error('GAP Table 10 missing');
    const rows: LeaderboardRow[] = [];
    for (const rawLine of lines.slice(hi + 1)) {
      const m = rawLine.slice(0, 62).trim().match(/^(Lee et al\. \(2017\)|Parallelism\+URL|Parallelism)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d{2})\s+(\d+\.\d)$/);
      if (!m) continue;
      const raw = m[1];
      const [masculine, feminine, bias, score] = [m[2], m[3], m[4], m[5]].map(Number);
      const model = raw === 'Parallelism+URL' ? 'Parallelism' : raw;
      const setting = raw === 'Parallelism+URL' ? 'Page-context (with URL)' : 'Snippet-context';
      rows.push({ model, setting, score, metrics: { masculine, feminine, bias } });
    }
    return checked(rows, 3);
  },
};

export default board;
