import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1475.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2501.04070';

export default {
  benchmark: 'icl-50',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ICL-50 (ACL 2025, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    k0: { name: '0-Shot', unit: 'score', better: 'higher' },
    k1: { name: '1-Shot', unit: 'score', better: 'higher' },
    k10: { name: '10-Shot', unit: 'score', better: 'higher' },
    k50: { name: '50-Shot', unit: 'score', better: 'higher' },
    k70: { name: '70-Shot', unit: 'score', better: 'higher' },
    max_0_70: { name: 'Max (0 to 70 Shots)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean CLSClusteringS2S score (0 to 1 scale) across the 11 shared shot counts (k = 0, 1, 3, 5, 10, 20, 30, 40, 50, 60, 70) in Table 3 (Llama-2-7b-chat-hf) and Table 4 (Mistral-7B-Instruct-v0.2) of the ICL-50 paper (ACL 2025). Higher is better. Untrained baselines (NFT) map to catalog checkpoints, while IT, MetaICL, and DrICL fine-tuned checkpoints are kept separate.',
  aliases: {
    'Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 3);
    const rows: LeaderboardRow[] = [];

    const parseBlock = (sec: string, baseModel: string, expectedNums: number) => {
      const variants = ['NFT', 'IT', 'MetaICL', 'DrICL'];
      const cleaned = sec.replace(/CLSClusteringS2S(?:id)?/g, '   ');
      let found = 0;
      for (const r of parsePdfRows(cleaned, { minNums: expectedNums, maxNums: expectedNums })) {
        if (!variants.includes(r.label)) continue;
        const shots11 = r.nums.slice(0, 11);
        const model = r.label === 'NFT' ? baseModel : `${baseModel} (${r.label})`;
        rows.push({
          model,
          score: avg(shots11),
          metrics: {
            k0: shots11[0],
            k1: shots11[1],
            k10: shots11[4],
            k50: shots11[8],
            k70: shots11[10],
            max_0_70: Math.max(...shots11),
          },
        });
        found++;
        if (found === 4) break;
      }
    };

    const sec3 = sliceBetween(text, /CLSClusteringS2Sid/i, /ArxivClusteringS2Sood/i, 1500);
    // Include the two lines right before CLSClusteringS2Sid (NFT and IT precede the centered dataset label)
    const idx3 = text.indexOf('CLSClusteringS2Sid');
    const block3 = idx3 >= 0 ? text.slice(Math.max(0, idx3 - 450), idx3 + sec3.length) : sec3;
    parseBlock(block3, 'Llama-2-7b-chat-hf', 13);

    const idx4 = text.indexOf('Table 4: The performance variation');
    if (idx4 >= 0) {
      const block4 = text.slice(Math.max(0, idx4 - 1600), idx4);
      const clsStart = block4.indexOf('k=200');
      const clsEnd = block4.indexOf('TweetSentimentExtraction');
      if (clsStart >= 0 && clsEnd > clsStart) {
        parseBlock(block4.slice(clsStart, clsEnd), 'Mistral-7B-Instruct-v0.2', 17);
      }
    }

    if (rows.length !== 8) throw new Error(`icl-50: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
