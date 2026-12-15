import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.760.pdf';

const board: Leaderboard = {
  benchmark: 'prive-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.760/',
  feed: FEED,
  terms: 'Tables 1 and 7 from the PriVE-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged counterfactual accuracy across five domains in the raw counterfactual-only setting.',
  parts: {
    existence: 'Object Existence',
    counting: 'Counting',
    fashion: 'Fashion',
    industry: 'Industry',
    medical: 'Medical',
  },
  stats: {
    origAcc: { name: 'Original Accuracy', unit: '%', better: 'higher' },
    cfPfer: { name: 'Prior-Following Error Rate', unit: '%', better: 'lower' },
    cfOther: { name: 'Other Error Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(text, /Model\s+Orig\.\s+CF Acc\s+CF PFER/, /Table 1:\s*Main PriVE-Bench/, 4000);
    const t7 = sliceBetween(text, /Model\s+Existence\s+Counting\s+Fashion\s+Industry\s+Medical/, /Table 7:\s*Raw counterfactual-only/, 4000);

    const byDomain = new Map<string, Record<string, number>>();
    for (const line of t7.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)\/\d+(?:\.\d+)?\/\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\/\d+(?:\.\d+)?\/\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\/\d+(?:\.\d+)?\/\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\/\d+(?:\.\d+)?\/\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\/\d+(?:\.\d+)?\/\d+(?:\.\d+)?\s*$/,
      );
      if (!m) continue;
      const model = cleanCell(m[1]);
      if (!model || isRefRow(model)) continue;
      byDomain.set(model, {
        existence: Number(m[2]),
        counting: Number(m[3]),
        fashion: Number(m[4]),
        industry: Number(m[5]),
        medical: Number(m[6]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+[+-]\d+(?:\.\d+)?\s*\//,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const domainParts = byDomain.get(rawModel) ?? {};
      rows.push({
        model: guardSnapshot(rawModel),
        score: Number(m[3]),
        metrics: {
          ...domainParts,
          origAcc: Number(m[2]),
          cfPfer: Number(m[4]),
          cfOther: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
