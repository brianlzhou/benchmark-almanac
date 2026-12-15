import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1392.pdf';

const board: Leaderboard = {
  benchmark: 'basa-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1392/',
  feed: FEED,
  terms: 'Table 2 from the BASA-Bench ACL 2026 paper (2026.acl-long.1392, ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged Average Normalized Levenshtein Similarity (ANLS, 0 to 1) over 11 low-resource languages from Table 2, with CER, WER, BLEU, and METEOR in stats.',
  stats: {
    cer: { name: 'Character Error Rate (CER)', unit: 'score', better: 'lower' },
    wer: { name: 'Word Error Rate (WER)', unit: 'score', better: 'lower' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model Type\s+Methods\s+CER/, /Table 2:\s*Overall results on BASA-Bench/i, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s+(\d+\.\d{4})\s+(\d+\.\d{4})\s+(\d+\.\d{4})\s+(\d+\.\d{4})\s+(\d+\.\d{4})\s*$/);
      if (!m) continue;
      const rawName = cleanCell(
        m[1].replace(/^(?:Pipeline Tools|Expert VLMs|General VLMs|Ours)\s+/i, ''),
      );
      if (!rawName) continue;
      const [cer, wer, bleu, anls, meteor] = m.slice(2, 7).map(Number);
      rows.push({
        model: guardSnapshot(rawName),
        score: round(anls, 4),
        metrics: {
          cer: round(cer, 4),
          wer: round(wer, 4),
          bleu: round(bleu, 4),
          meteor: round(meteor, 4),
        },
      });
    }
    if (rows.length !== 14) throw new Error(`basa-bench: expected 14 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
