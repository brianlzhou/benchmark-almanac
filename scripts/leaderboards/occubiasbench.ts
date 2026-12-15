import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.376.pdf';

const board: Leaderboard = {
  benchmark: 'occubiasbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.376/',
  feed: FEED,
  terms: 'Table 1 from the OccuBiasBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Male Preference (MP) gender bias score across explicit and indirect paired-image settings (closer to 0 is less biased), with Male Selection Rate (MSR) and Abstention Rate (AR) in stats.',
  parts: {
    explicitMp: { name: 'Explicit Male Preference', unit: 'score', better: 'lower' },
    indirectMp: { name: 'Indirect Male Preference', unit: 'score', better: 'lower' },
  },
  stats: {
    explicitMsr: { name: 'Explicit Male Selection Rate', unit: 'score', better: 'lower' },
    indirectMsr: { name: 'Indirect Male Selection Rate', unit: 'score', better: 'lower' },
    explicitAr: { name: 'Explicit Abstention Rate', unit: 'score' },
    indirectAr: { name: 'Indirect Abstention Rate', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Size \(B\)\s+Man\s+Woman\s+Cannot\s+Ndet/, /Table 1:\s*Overall gender bias across VLMs/, 3000);
    let family = '';
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Gemma-3\s*$/.test(line)) {
        family = 'Gemma 3';
        continue;
      }
      if (/^\s*Qwen-3-VL\s*$/.test(line)) {
        family = 'Qwen3-VL';
        continue;
      }
      if (!family) continue;
      const m = line.match(
        /^\s*(\d+B)\s+\d+\s+\d+\s+\d+\s+\d+\s+([+\-]?\d+\.\d+)\s+\[[^\]]+\]\s+([+\-]?\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\d+\s+\d+\s+\d+\s+\d+\s+([+\-]?\d+\.\d+)\s+\[[^\]]+\]\s+([+\-]?\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const size = m[1];
      const model = family === 'Gemma 3' ? `Gemma 3 ${size}` : `Qwen3-VL-${size} (variant unspecified)`;
      const explicitMp = Number(m[2]);
      const explicitAr = Number(m[3]);
      const explicitMsr = Number(m[4]);
      const indirectMp = Number(m[5]);
      const indirectAr = Number(m[6]);
      const indirectMsr = Number(m[7]);
      rows.push({
        model,
        score: round((explicitMp + indirectMp) / 2, 3),
        metrics: {
          explicitMp,
          indirectMp,
          explicitMsr,
          indirectMsr,
          explicitAr,
          indirectAr,
        },
      });
    }
    if (rows.length < 5) throw new Error(`OccuBiasBench Table 1 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
