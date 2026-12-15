// Visual Object Tracking Challenge (VOT 2013) evaluates 27 visual trackers across three experiments
// (baseline, region noise, and grayscale). Table 1 reports average ranks combining accuracy rank (RA)
// and robustness rank (RR) for each experiment plus overall average rank R_Sigma (lower is better).
// Note: the catalog record lists unit score with higher better, whereas Table 1 ranks by lower average rank.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content_iccv_workshops_2013/W03/papers/Kristan_The_Visual_Object_2013_ICCV_paper.pdf';

const board: Leaderboard = {
  benchmark: 'visual-object-tracking-challenge',
  static: 'paper',
  url: 'https://www.votchallenge.net/vot2013/',
  feed,
  terms: 'CVF provides open access to this workshop paper at https://openaccess.thecvf.com/ICCV2013_workshops/W03.',
  headline: 'Table 1 ranks trackers by overall average rank R_Sigma across three experiments, where lower rank is better.',
  verified: 'Tracker verified by the VOT 2013 committee.',
  parts: {
    exp1Rank: { name: 'Experiment 1 average rank', unit: 'score', better: 'lower' },
    exp2Rank: { name: 'Experiment 2 average rank', unit: 'score', better: 'lower' },
    exp3Rank: { name: 'Experiment 3 average rank', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Ranking results.')[1]?.split('3.2. Results')[0];
    if (!section?.includes('Experiment 1') || !section.includes('MORP')) {
      throw new Error('Missing VOT 2013 Table 1');
    }
    const num10 = Array.from({ length: 10 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][A-Za-z0-9+_-]*(?:∗)?)\\s+${num10}\\s*$`, 'gm');
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(rowRe)) {
      const verified = m[1].endsWith('∗');
      const model = m[1].replace(/∗$/, '').trim();
      const vals = m.slice(2).map(Number);
      rows.push({
        model,
        verified,
        score: vals[9],
        metrics: { exp1Rank: vals[2], exp2Rank: vals[5], exp3Rank: vals[8] },
      });
    }
    return checked(rows, 27);
  },
};

export default board;
