// CoVoST 2 (Wang et al., Interspeech 2021): Table 3 reports overall test BLEU averaged across
// all 36 translation directions (21 X->En and 15 En->X) for bilingual and multilingual models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://www.isca-archive.org/interspeech_2021/wang21s_interspeech.pdf';

const board: Leaderboard = {
  benchmark: 'covost2',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 3 Overall 36-direction Avg BLEU)`,
  terms: 'ISCA Archive hosts the open-access CoVoST 2 paper. The almanac credits and links the authors.',
  headline: 'Average test BLEU across all 36 translation directions from Table 3 of the CoVoST 2 paper, with X->En and En->X breakdowns in parts.',
  parts: {
    xEnHr: 'X->En high-resource',
    xEnLr: 'X->En low-resource',
    xEn21: 'X->En (21 directions)',
    enX15: 'En->X (15 directions)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const start = raw.indexOf('Table 3: Average test BLEU');
    const end = raw.indexOf('are on par or outperform', start);
    if (start < 0 || end < 0) throw new Error('CoVoST 2 PDF Table 3 missing');

    const rows: LeaderboardRow[] = [];
    const lines = raw.slice(start, end).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      // Read only the left column (Table 3 sits left of Table 4 in a 2-column layout)
      const left = lines[i].slice(0, 72);
      const m = left.match(
        /^\s*(Bi\. ST|Bi\. MT \+ Rev|A2A MT|ASR-M \+ A2A|ASR-L \+ A2A|A2A-M|A2A-L)\s+(?:[X7]\s+)?(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      let model = m[1].trim();
      if (model.endsWith('A2A') && /^\s*MT\b/.test((lines[i + 1] ?? '').slice(0, 40))) {
        model = `${model} MT`;
      }
      rows.push({
        model,
        score: Number(m[6]),
        metrics: {
          xEnHr: Number(m[2]),
          xEnLr: Number(m[3]),
          xEn21: Number(m[4]),
          enX15: Number(m[5]),
        },
      });
    }
    if (rows.length < 6) throw new Error(`Expected at least 6 CoVoST 2 Table 3 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
