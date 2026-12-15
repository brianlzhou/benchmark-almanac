import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.439.pdf';

function parseStrategy(sec: string): Map<string, { nq: number; eq: number; mq: number; wq: number; afterMean: number }> {
  const out = new Map<string, { nq: number; eq: number; mq: number; wq: number; afterMean: number }>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]{2,24}?)\s+(\d+\.\d+)\s*→\s*(\d+\.\d+)\*?\s+-?\d+\.\d+\s*→\s*-?\d+\.\d+\s+\d+\.\d+\s*→\s*\d+\.\d+\s+(\d+\.\d+)\s*→\s*(\d+\.\d+)\*?\s+-?\d+\.\d+\s*→\s*-?\d+\.\d+\s+\d+\.\d+\s*→\s*\d+\.\d+\s+(\d+\.\d+)\s*→\s*(\d+\.\d+)\*?\s+-?\d+\.\d+\s*→\s*-?\d+\.\d+\s+\d+\.\d+\s*→\s*\d+\.\d+\s+(\d+\.\d+)\s*→\s*(\d+\.\d+)\*?/);
    if (!m) continue;
    const model = m[1].trim();
    if (isRefRow(model)) continue;
    const nq = Number(m[2]), nqA = Number(m[3]);
    const eq = Number(m[4]), eqA = Number(m[5]);
    const mq = Number(m[6]), mqA = Number(m[7]);
    const wq = Number(m[8]), wqA = Number(m[9]);
    out.set(model, { nq, eq, mq, wq, afterMean: round((nqA + eqA + mqA + wqA) / 4, 2) });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'popmcq',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.439/',
  feed: FEED,
  terms: 'Table 43 from the PopMCQ EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean baseline accuracy (%) across NQ, EntityQuestions, MuSiQue, and WebQuestions under the S2 Popular Trap adversarial strategy (Table 43), with S1 control and PopDebias scores in stats.',
  parts: {
    nqS2: { name: 'Natural Questions (S2 Popular Trap)', unit: '%' },
    entityQuestionsS2: { name: 'EntityQuestions (S2 Popular Trap)', unit: '%' },
    musiqueS2: { name: 'MuSiQue (S2 Popular Trap)', unit: '%' },
    webQuestionsS2: { name: 'WebQuestions (S2 Popular Trap)', unit: '%' },
  },
  stats: {
    s1BaselineMean: { name: 'S1 Baseline Control Mean Accuracy', unit: '%' },
    s2PopDebiasMean: { name: 'S2 After PopDebias Mean Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t43 = sliceBetween(text, /Table 43:\s*Comprehensive Debiasing Results/, /S4:\s*Direct/, 14000);
    const s1Sec = sliceBetween(t43, /S1:\s*Baseline/, /S2:\s*Pop Trap/, 5000);
    const s2Sec = sliceBetween(t43, /S2:\s*Pop Trap/, /S3:\s*Gradient/, 5000);
    const s1Map = parseStrategy(s1Sec);
    const s2Map = parseStrategy(s2Sec);
    const rows: LeaderboardRow[] = [];
    for (const [raw, s2] of s2Map) {
      const s1 = s1Map.get(raw);
      rows.push({
        model: guardSnapshot(raw),
        score: round((s2.nq + s2.eq + s2.mq + s2.wq) / 4, 2),
        metrics: {
          nqS2: s2.nq,
          entityQuestionsS2: s2.eq,
          musiqueS2: s2.mq,
          webQuestionsS2: s2.wq,
          ...(s1 ? { s1BaselineMean: round((s1.nq + s1.eq + s1.mq + s1.wq) / 4, 2) } : {}),
          s2PopDebiasMean: s2.afterMean,
        },
      });
    }
    if (rows.length < 10) throw new Error('PopMCQ Table 43 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
