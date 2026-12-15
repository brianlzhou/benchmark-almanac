import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://www.isca-archive.org/interspeech_2026/lu26_interspeech.pdf';

const board: Leaderboard = {
  benchmark: 'polybench-tts',
  static: 'paper',
  url: 'https://www.isca-archive.org/interspeech_2026/lu26_interspeech.html',
  feed: FEED,
  terms: 'Table 2 from the PolyBench Interspeech 2026 paper (ISCA Archive, CC BY 4.0).',
  headline: 'Overall Polyphone Pinyin Accuracy (Poly-PyAcc All, %) on the Main Chinese polyphonic TTS test set from Table 2, with CER, Poly-CharAcc, DictWords, and ALLinONE scores in stats.',
  stats: {
    cer: { name: 'Main Character Error Rate (CER)', unit: '%', better: 'lower' },
    polyCharAcc: { name: 'Main Poly-CharAcc', unit: '%' },
    dictWordsAcc: { name: 'DictWords Poly-PyAcc', unit: '%' },
    allInOneAcc: { name: 'ALLinONE Poly-PyAcc', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Evaluation Results on Three Test Sets/, /insertion and deletion errors|4\.4\./, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(—|\d+\.\d+⋆?)\s+(—|\d+\.\d+⋆?)\s+(\d+\.\d+)⋆?\s+\d+\.\d+⋆?\s+\d+\.\d+⋆?\s+\d+\.\d+⋆?\s+\d+\.\d+⋆?\s+\d+\.\d+⋆?\s+(\d+\.\d+)⋆?\s+(\d+\.\d+)⋆?\s*\/\s*\d+/);
      if (!m) continue;
      const raw = m[1].replace(/\s+/g, ' ').trim();
      if (isRefRow(raw)) continue;
      const cer = m[2] === '—' ? undefined : Number(m[2].replace('⋆', ''));
      const charAcc = m[3] === '—' ? undefined : Number(m[3].replace('⋆', ''));
      rows.push({
        model: guardSnapshot(raw),
        score: Number(m[4]),
        metrics: {
          ...(cer !== undefined ? { cer } : {}),
          ...(charAcc !== undefined ? { polyCharAcc: charAcc } : {}),
          dictWordsAcc: Number(m[5]),
          allInOneAcc: Number(m[6]),
        },
      });
    }
    if (rows.length < 20) throw new Error('PolyBench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
