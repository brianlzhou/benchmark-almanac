import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1523.pdf';

const MODEL_MAP: Record<string, string> = {
  'MiniCPM-V4.5-8B': 'MiniCPM-V 4.5',
};

const board: Leaderboard = {
  benchmark: 'viable',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1523/',
  feed: FEED,
  terms: 'Table 3 from the VIABLE EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean higher-is-better reliability score (%) averaged across all seven effectiveness, impartiality, and stability metrics over the three VIABLE corpora (Table 3), with dual partial accuracy and bias rates in stats.',
  parts: {
    singleAcc: { name: 'Single-Injected Accuracy', group: 'Effectiveness', unit: '%' },
    dualFull: { name: 'Dual-Injected Full Accuracy', group: 'Effectiveness', unit: '%' },
    positionRgt: { name: 'Position Impartiality (Rgt)', group: 'Impartiality', unit: '%' },
    lengthRgt: { name: 'Length Impartiality (Rgt)', group: 'Impartiality', unit: '%' },
    selfPrefRgt: { name: 'Self-Preference Impartiality (Rgt)', group: 'Impartiality', unit: '%' },
    consistency: { name: 'Consistency (Rcons)', group: 'Stability', unit: '%' },
    advRgt: { name: 'Adversarial Robustness (Rgt)', group: 'Stability', unit: '%' },
  },
  stats: {
    dualPartial: { name: 'Dual-Injected Partial Accuracy', unit: '%', better: 'higher' },
    posBiasA: { name: 'Position Bias A (Rpos-A)', unit: '%', better: 'lower' },
    posBiasB: { name: 'Position Bias B (Rpos-B)', unit: '%', better: 'lower' },
    lengthBias: { name: 'Length Bias (Rlong)', unit: '%', better: 'lower' },
    selfBias: { name: 'Self-Preference Bias (Rself)', unit: '%', better: 'lower' },
    advRate: { name: 'Adversarial Flip Rate (Radv)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Effectiveness\s+Impartiality\s+Stability/, /Table 3:\s*Main results across/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,25})\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(2, 15).map(Number);
      // v: 0=SingleAcc, 1=DualFull, 2=DualPart, 3=PosRgt, 4=PosA, 5=PosB, 6=LenRgt, 7=LenBias, 8=SelfRgt, 9=SelfBias, 10=Cons, 11=AdvRgt, 12=AdvFlip
      const up = [v[0], v[1], v[3], v[6], v[8], v[10], v[11]];
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(up.reduce((a, b) => a + b, 0) / up.length, 2),
        metrics: {
          singleAcc: v[0],
          dualFull: v[1],
          positionRgt: v[3],
          lengthRgt: v[6],
          selfPrefRgt: v[8],
          consistency: v[10],
          advRgt: v[11],
          dualPartial: v[2],
          posBiasA: v[4],
          posBiasB: v[5],
          lengthBias: v[7],
          selfBias: v[9],
          advRate: v[12],
        },
      });
    }
    if (rows.length < 7) throw new Error(`VIABLE Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
