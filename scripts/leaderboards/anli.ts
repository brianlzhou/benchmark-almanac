// ANLI (Nie et al., ACL 2020): Table 3 reports pooled test accuracy (%) on combined A1+A2+A3
// ("ANLI" column) alongside per-round A1, A2, A3 and annotator-exclusive ANLI-E accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://aclanthology.org/2020.acl-main.441.pdf';

const board: Leaderboard = {
  benchmark: 'anli',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 3 pooled ANLI column)`,
  terms: 'ACL Anthology hosts the open-access ANLI paper (CC BY 4.0). The almanac credits and links the authors.',
  headline: 'Pooled test accuracy (%) across ANLI rounds A1, A2, and A3 from Table 3 of the ANLI paper.',
  parts: {
    a1: 'Round 1 (A1)',
    a2: 'Round 2 (A2)',
    a3: 'Round 3 (A3)',
    anliE: 'Annotator-exclusive (ANLI-E)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const start = raw.indexOf('Model       Training Data');
    const end = raw.indexOf('Table 3: Model Performance.', start);
    if (start < 0 || end < 0) throw new Error('ANLI PDF Table 3 missing');
    const block = raw.slice(start, end);

    const parsed: { familyHint?: string; trainData: string; a1: number; a2: number; a3: number; anli: number; anliE: number }[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(BERT|XLNet|RoBERTa)\s+)?([A-Za-z0-9+,?]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\d+\.\d+/,
      );
      if (!m) continue;
      parsed.push({
        familyHint: m[1],
        trainData: m[2].replace(/\?\d+/g, ''),
        a1: Number(m[3]),
        a2: Number(m[4]),
        a3: Number(m[5]),
        anli: Number(m[6]),
        anliE: Number(m[7]),
      });
    }
    if (parsed.length !== 11) throw new Error(`Expected 11 ANLI Table 3 rows, got ${parsed.length}`);
    // Table 3 vertically centers the multi-row family labels: rows 0..4 are BERT, row 5 is XLNet, rows 6..10 are RoBERTa
    if (parsed[2].familyHint !== 'BERT' || parsed[5].familyHint !== 'XLNet' || parsed[8].familyHint !== 'RoBERTa') {
      throw new Error('ANLI Table 3 model block alignment changed');
    }
    const rows: LeaderboardRow[] = parsed.map((p, idx) => ({
      model: idx < 5 ? 'BERT-Large' : idx === 5 ? 'XLNet-Large' : 'RoBERTa-Large',
      score: p.anli,
      setting: `trained on ${p.trainData}`,
      metrics: { a1: p.a1, a2: p.a2, a3: p.a3, anliE: p.anliE },
    }));
    return rows;
  },
};
export default board;
