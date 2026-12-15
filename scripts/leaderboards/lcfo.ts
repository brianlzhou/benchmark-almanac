import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.556.pdf';

function cleanModelName(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^LL\s*A\s*MA\s*3\.1-70B$/i.test(s)) return 'Llama 3.1-70B';
  if (/^LL\s*A\s*MA\s*3\.1-8B$/i.test(s)) return 'Llama 3.1-8B';
  return s;
}

const board: Leaderboard = {
  benchmark: 'lcfo',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.08268',
  feed: FEED,
  terms: 'Tables 2 and 3 from the LCFO ACL 2025 Findings paper (2025.findings-acl.556, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean human evaluation score (1 to 10 scale) across LCFO 5%, 10%, and 20% summarization (Table 2) and 5x summary expansion (Table 3), with per-task human scores in parts and HelloEval (HE) and automatic average scores in stats.',
  parts: {
    sum5Hum: { name: 'Summarization 5% (Human)', group: 'Summarization', unit: 'score' },
    sum10Hum: { name: 'Summarization 10% (Human)', group: 'Summarization', unit: 'score' },
    sum20Hum: { name: 'Summarization 20% (Human)', group: 'Summarization', unit: 'score' },
    exp5Hum: { name: 'Summary Expansion x5 (Human)', group: 'Expansion', unit: 'score' },
  },
  stats: {
    sumHeMean: { name: 'Summarization Mean HelloEval (HE)', unit: 'score', better: 'higher' },
    exp5He: { name: 'Summary Expansion x5 HelloEval (HE)', unit: 'score', better: 'higher' },
    sumAvgMean: { name: 'Summarization Mean Auto AVG', unit: 'score', better: 'higher' },
    exp5Avg: { name: 'Summary Expansion x5 Auto AVG', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(
      text,
      /Output\s+R-L\(↑\)\s+REP-3\(↓\)/,
      /Table 2:\s*Performance on the summarization task/i,
      4000,
    );
    const t3 = sliceBetween(
      text,
      /Table 2:\s*Performance on the summarization task/i,
      /Table 3:\s*Performance on the summary expansion task/i,
      3000,
    );

    const sumMap = new Map<string, Record<string, { avg: number; he: number; hum: number }>>();
    let split = '';
    for (const line of t2.split(/\r?\n/)) {
      const sm = line.match(/LCFO\.(5|10|20)%/);
      if (sm) { split = sm[1]; continue; }
      if (!split) continue;
      const m = line.match(
        /^\s*(GPT-4o-mini|LL\s*A\s*MA\s*3\.1-(?:70B|8B)|Human)\s+(?:n\/a|\d+\.\d+)\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const name = cleanModelName(m[1]);
      if (isRefRow(name)) continue;
      const entry = sumMap.get(name) ?? {};
      entry[split] = { avg: Number(m[2]), he: Number(m[3]), hum: Number(m[4]) };
      sumMap.set(name, entry);
    }

    const expMap = new Map<string, { avg: number; he: number; hum: number }>();
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4o-mini|LL\s*A\s*MA\s*3\.1-(?:70B|8B))\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const name = cleanModelName(m[1]);
      expMap.set(name, { avg: Number(m[2]), he: Number(m[3]), hum: Number(m[4]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, s] of sumMap) {
      const exp = expMap.get(name);
      if (!s['5'] || !s['10'] || !s['20'] || !exp) continue;
      const meanHum = round((s['5'].hum + s['10'].hum + s['20'].hum + exp.hum) / 4, 3);
      const sumHeMean = round((s['5'].he + s['10'].he + s['20'].he) / 3, 2);
      const sumAvgMean = round((s['5'].avg + s['10'].avg + s['20'].avg) / 3, 3);
      rows.push({
        model: guardSnapshot(name),
        score: meanHum,
        metrics: {
          sum5Hum: s['5'].hum,
          sum10Hum: s['10'].hum,
          sum20Hum: s['20'].hum,
          exp5Hum: exp.hum,
          sumHeMean,
          exp5He: exp.he,
          sumAvgMean,
          exp5Avg: exp.avg,
        },
      });
    }
    if (rows.length !== 3) throw new Error(`lcfo: expected 3 model rows from Tables 2-3, got ${rows.length}`);
    return rows;
  },
};

export default board;
