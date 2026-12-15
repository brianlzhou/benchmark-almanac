import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.acl-long.887.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2306.04085';

function normalizeModel(raw: string): string {
  const s = raw.replace(/[†‡⋆*]+$/g, '').trim();
  // Section 3.2 and Appendix A specify code-davinci-002 for Codex, bigscience/bloom (176B) for BLOOM,
  // and mT5-large / XLM-R+PTR fine-tuned on 10% few-shot data.
  if (/^XLM-R\+PTR$/i.test(s)) return 'XLM-R+PTR +FewShot-FT';
  if (/^mT5$/i.test(s)) return 'mT5-large +FewShot-FT';
  if (/^Codex$/i.test(s)) return 'code-davinci-002';
  if (/^BLOOM$/i.test(s)) return 'BLOOM-176B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'xsemplr',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from XSemPLR (ACL Anthology 2023.acl-long.887, Table 2), licensed under CC BY 4.0.',
  parts: {
    matis: { name: 'MATIS', group: 'Dataset', unit: '%', better: 'higher' },
    mGeoQuery: { name: 'MGeoQuery', group: 'Dataset', unit: '%', better: 'higher' },
    mSpider: { name: 'MSpider', group: 'Dataset', unit: '%', better: 'higher' },
    mNLmaps: { name: 'MNLmaps', group: 'Dataset', unit: '%', better: 'higher' },
    mOvernight: { name: 'MOvernight', group: 'Dataset', unit: '%', better: 'higher' },
    mcwq: { name: 'MCWQ', group: 'Dataset', unit: '%', better: 'higher' },
    mSchema2QA: { name: 'MSchema2QA', group: 'Dataset', unit: '%', better: 'higher' },
    mtop: { name: 'MTOP', group: 'Dataset', unit: '%', better: 'higher' },
    mCoNaLa: { name: 'MCoNaLa', group: 'Dataset', unit: '%', better: 'higher' },
    crossLingualZeroShot: { name: 'Cross-Lingual Zero-Shot Avg', group: 'Transfer', unit: '%', better: 'higher' },
  },
  headline:
    'Average exact match accuracy (%) across all nine XSemPLR datasets under the Monolingual Few-Shot setting in Table 2 of the XSemPLR paper (ACL 2023), the track comparing all model families including 8-shot in-context LLMs (BLOOM-176B and code-davinci-002), with Cross-Lingual Zero-Shot averages in parts. Higher is better.',
  aliases: {
    'BLOOM-176B': 'bloom-176b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const tbl = sliceBetween(text, /MATIS\s+MGeoQuery\s+MSpider\s+MNLmaps/i, /Table 2:\s*Results on/i, 5000);
    const monoFsSec = sliceBetween(tbl, /Monolingual Few-Shot/i, /\n\s*Multilingual\s*\n/i, 1500);
    const clZsSec = sliceBetween(tbl, /Cross-lingual Zero-Shot Transfer/i, /Cross-lingual Few-Shot Transfer/i, 1500);
    const monoRows = parsePdfRows(monoFsSec, { minNums: 10, maxNums: 10 });
    const clRows = parsePdfRows(clZsSec, { minNums: 10, maxNums: 10 });
    if (monoRows.length !== 4 || clRows.length !== 4) {
      throw new Error(`xsemplr: expected 4 rows each in Monolingual Few-Shot (${monoRows.length}) and Cross-lingual Zero-Shot (${clRows.length})`);
    }
    const clByModel = new Map<string, number>();
    for (const r of clRows) {
      clByModel.set(normalizeModel(r.label), r.nums[9]);
    }
    return monoRows.map((r) => {
      const model = normalizeModel(r.label);
      const [matis, mGeoQuery, mSpider, mNLmaps, mOvernight, mcwq, mSchema2QA, mtop, mCoNaLa, avg] = r.nums;
      const clAvg = clByModel.get(model);
      if (clAvg === undefined) throw new Error(`xsemplr: missing Cross-lingual Zero-Shot avg for ${model}`);
      return {
        model: guardSnapshot(model),
        score: avg,
        metrics: {
          matis, mGeoQuery, mSpider, mNLmaps, mOvernight, mcwq, mSchema2QA, mtop, mCoNaLa,
          crossLingualZeroShot: clAvg,
        },
      };
    });
  },
} satisfies Leaderboard;
