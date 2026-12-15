import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.756.pdf';

const board: Leaderboard = {
  benchmark: 'bimed-mbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.07769',
  feed: FEED,
  terms: 'Tables 3 and 4 from the BiMediX2 (BiMed-MBench) EMNLP 2025 Findings paper (2025.findings-emnlp.756, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted bilingual mean of English Overall (Table 3) and Arabic Overall (Table 4) accuracy (%) on BiMed-MBench, with English and Arabic overall and per-modality/task accuracies in parts.',
  parts: {
    enOverall: { name: 'English Overall', group: 'Language', unit: '%' },
    arOverall: { name: 'Arabic Overall', group: 'Language', unit: '%' },
    enConversation: { name: 'English Conversation', group: 'English', unit: '%' },
    enDescription: { name: 'English Description', group: 'English', unit: '%' },
    enCxr: { name: 'English CXR', group: 'English', unit: '%' },
    enMri: { name: 'English MRI', group: 'English', unit: '%' },
    enHistology: { name: 'English Histology', group: 'English', unit: '%' },
    enGross: { name: 'English Gross', group: 'English', unit: '%' },
    enCt: { name: 'English CT', group: 'English', unit: '%' },
    arConversation: { name: 'Arabic Conversation', group: 'Arabic', unit: '%' },
    arDescription: { name: 'Arabic Description', group: 'Arabic', unit: '%' },
    arCxr: { name: 'Arabic CXR', group: 'Arabic', unit: '%' },
    arMri: { name: 'Arabic MRI', group: 'Arabic', unit: '%' },
    arHistology: { name: 'Arabic Histology', group: 'Arabic', unit: '%' },
    arGross: { name: 'Arabic Gross', group: 'Arabic', unit: '%' },
    arCt: { name: 'Arabic CT', group: 'Arabic', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t3 = sliceBetween(
      text,
      /Model\s+Conversation\s+Description\s+CXR\s+MRI\s+Histology\s+Gross\s+CT\s+Overall/,
      /Table 3:\s*BiMed-MBench English Evaluation/i,
      3000,
    );
    const t4 = sliceBetween(
      text,
      /Table 3:\s*BiMed-MBench English Evaluation/i,
      /Table 4:\s*BiMed-MBench Arabic Evaluation/i,
      3000,
    );

    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/;
    const enMap = new Map<string, number[]>();
    const arMap = new Map<string, number[]>();

    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const name = m[1].trim();
      if (isRefRow(name)) continue;
      enMap.set(name, m[2].trim().split(/\s+/).map(Number));
    }
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const name = m[1].trim();
      if (isRefRow(name)) continue;
      arMap.set(name, m[2].trim().split(/\s+/).map(Number));
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, en] of enMap) {
      const ar = arMap.get(name);
      if (!ar || en.length !== 8 || ar.length !== 8) continue;
      const bilingualAvg = round((en[7] + ar[7]) / 2, 2);
      rows.push({
        model: guardSnapshot(name),
        score: bilingualAvg,
        metrics: {
          enOverall: en[7],
          arOverall: ar[7],
          enConversation: en[0],
          enDescription: en[1],
          enCxr: en[2],
          enMri: en[3],
          enHistology: en[4],
          enGross: en[5],
          enCt: en[6],
          arConversation: ar[0],
          arDescription: ar[1],
          arCxr: ar[2],
          arMri: ar[3],
          arHistology: ar[4],
          arGross: ar[5],
          arCt: ar[6],
        },
      });
    }
    if (rows.length !== 7) throw new Error(`bimed-mbench: expected 7 rows from Tables 3-4, got ${rows.length}`);
    return rows;
  },
};

export default board;
