import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.1305.pdf';

// Exact retrieval model identifiers from Appendix Table 9.
const MODEL_MAP: Record<string, string> = {
  'Text2Vec(large)': 'GanymedeNil/text2vec-large-chinese',
  mContriever: 'facebook/mcontriever-msmarco',
  BM25: 'BM25',
  'OpenAI-Ada-002': 'text-embedding-ada-002',
  'M3E(large)': 'moka-ai/m3e-large',
  'mE5(large)': 'intfloat/multilingual-e5-large',
  'piccolo(large)': 'sensenova/piccolo-large-zh',
  'GTE(large)': 'thenlper/gte-large-zh',
  'BGE(large)': 'BAAI/bge-large-zh-v1.5',
  'PEG(large)': 'TownsWu/PEG',
};

const board: Leaderboard = {
  benchmark: 'cmirb',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.20050',
  feed: FEED,
  terms: 'Tables 2 and 9 from the CMIRB EMNLP 2025 Findings paper (2025.findings-emnlp.1305, ACL Anthology, CC BY 4.0).',
  headline: 'Average nDCG@10 across all ten Chinese medical retrieval datasets in Table 2, with per-dataset nDCG@10 scores in parts.',
  harnesses: 'system',
  parts: {
    medExam: { name: 'MedExam', group: 'Knowledge Retrieval', unit: 'score' },
    duBaike: { name: 'DuBaike', group: 'Knowledge Retrieval', unit: 'score' },
    dxyDis: { name: 'DXYDis', group: 'Knowledge Retrieval', unit: 'score' },
    medical: { name: 'Medical', group: 'Consultation Retrieval', unit: 'score' },
    cmedqa: { name: 'Cmedqa', group: 'Consultation Retrieval', unit: 'score' },
    dxyCon: { name: 'DXYCon', group: 'Consultation Retrieval', unit: 'score' },
    covid: { name: 'Covid', group: 'News', unit: 'score' },
    iiyiPost: { name: 'IIYiPost', group: 'Post', unit: 'score' },
    cslCite: { name: 'CSLCite', group: 'Literature Retrieval', unit: 'score' },
    cslRel: { name: 'CSLRel', group: 'Literature Retrieval', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Dataset\s+MedExam\s+DuBaike\s+DXYDis\./,
      /Table 2:\s*Performance of various Retrieval models on nDCG@10/i,
      4000,
    );
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\-()]+)\s+((?:\d+\.\d+∗?\s+){10}\d+\.\d+∗?)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName) || /^Improve\.?$/i.test(rawName)) continue;
      // Skip the repeated BGE(large) baseline row in the second section of Table 2.
      if (seen.has(rawName)) continue;
      seen.add(rawName);
      const nums = m[2].replace(/∗/g, '').trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const [medExam, duBaike, dxyDis, medical, cmedqa, dxyCon, covid, iiyiPost, cslCite, cslRel, avg] = nums;

      let modelName: string;
      let harness: string | undefined;
      if (rawName === 'HyDE' || rawName === 'SL-HyDE') {
        modelName = 'BAAI/bge-large-zh-v1.5';
        harness = rawName;
      } else {
        modelName = MODEL_MAP[rawName] ?? rawName;
      }

      rows.push({
        model: guardSnapshot(modelName),
        harness,
        score: avg,
        metrics: {
          medExam,
          duBaike,
          dxyDis,
          medical,
          cmedqa,
          dxyCon,
          covid,
          iiyiPost,
          cslCite,
          cslRel,
        },
      });
    }
    if (rows.length !== 12) throw new Error(`cmirb: expected 12 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
