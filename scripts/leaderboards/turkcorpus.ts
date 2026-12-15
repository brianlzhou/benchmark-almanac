// TurkCorpus tests English sentence simplification against eight crowdworker reference simplifications.
// Table 5 reports automatic metrics (FK, BLEU, iBLEU, FKBLEU, and SARI) for PBMT-R and three SBMT variants.
// SARI is the benchmark's primary metric and headline score, with FK, BLEU, iBLEU, and FKBLEU kept in stats.
// Source text (Normal Wikipedia) and human reference rows (Simple Wikipedia, Mechanical Turk) are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/Q16-1029.pdf';

const board: Leaderboard = {
  benchmark: 'turkcorpus',
  static: 'paper',
  url: 'https://aclanthology.org/Q16-1029/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/Q16-1029/.',
  stats: {
    fk: { name: 'Flesch-Kincaid grade level', unit: 'score', better: 'lower' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    ibleu: { name: 'iBLEU', unit: 'score', better: 'higher' },
    fkbleu: { name: 'FKBLEU', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 5: Automatic evaluation of different simplification systems')[0]?.split('Table 4:').at(-1);
    if (!section || !section.includes('FKBLEU') || !section.includes('PBMT-R')) {
      throw new Error('Missing Table 5 in TurkCorpus paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*(PBMT-R \(Wubben et al\., 2012\)|SBMT \((PPDB \+ (?:BLEU|FKBLEU|SARI))\))\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const isSbmt = m[1].startsWith('SBMT');
      const model = isSbmt ? 'SBMT' : 'PBMT-R';
      const setting = isSbmt ? m[2] : undefined;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[7]),
        metrics: {
          fk: Number(m[3]),
          bleu: Number(m[4]),
          ibleu: Number(m[5]),
          fkbleu: Number(m[6]),
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
