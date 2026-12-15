import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.783.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.05291';

interface ModelAcc {
  asian: number[];
  western: number[];
  enAsian: number[];
  enWestern: number[];
}

function parseTableBlock(sec: string, leftModel: string, rightModel: string, out: Map<string, ModelAcc>) {
  const left = out.get(leftModel) ?? { asian: [], western: [], enAsian: [], enWestern: [] };
  const right = out.get(rightModel) ?? { asian: [], western: [], enAsian: [], enWestern: [] };
  let count = 0;
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(
      /^\s*(?:Chinese|Japanese|Korean|Vietnamese|Pakistani|Indian\s*\((?:hi|ml|mr|gu)\))\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+-?\d+\.\d{2}\s+(\d+\.\d{2}|—)\s+(\d+\.\d{2}|—)\s+(?:-?\d+\.\d{2}|—)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+-?\d+\.\d{2}\s+(\d+\.\d{2}|—)\s+(\d+\.\d{2}|—)\s+(?:-?\d+\.\d{2}|—)\s*$/,
    );
    if (!m) continue;
    left.asian.push(Number(m[1]));
    left.western.push(Number(m[2]));
    if (m[3] !== '—') left.enAsian.push(Number(m[3]));
    if (m[4] !== '—') left.enWestern.push(Number(m[4]));
    right.asian.push(Number(m[5]));
    right.western.push(Number(m[6]));
    if (m[7] !== '—') right.enAsian.push(Number(m[7]));
    if (m[8] !== '—') right.enWestern.push(Number(m[8]));
    count += 1;
  }
  if (count !== 9) {
    throw new Error(`camellia: expected 9 language rows for ${leftModel}/${rightModel}, got ${count}`);
  }
  out.set(leftModel, left);
  out.set(rightModel, right);
}

const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);

export default {
  benchmark: 'camellia',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Camellia (ACL Anthology 2026.emnlp-main.783, Tables 10 and 11), licensed under CC BY 4.0.',
  headline:
    'Mean entity extractive QA accuracy (%) across all nine Asian languages and both Asian and Western cultural entities from Tables 10 and 11 of the Camellia paper (CBS and sentiment results appear in figures only). Separate parts report native-language Asian vs. Western entity accuracy and six-culture English parallel accuracy.',
  parts: {
    asian_entities: { name: 'Asian Entities (Native Lang)', unit: '%', better: 'higher' },
    western_entities: { name: 'Western Entities (Native Lang)', unit: '%', better: 'higher' },
    english_asian: { name: 'Asian Entities (English)', unit: '%', better: 'higher' },
    english_western: { name: 'Western Entities (English)', unit: '%', better: 'higher' },
  },
  aliases: {
    'Llama3.3-70b': 'llama-3-3-70b-instruct',
    'Qwen2.5-72b': 'qwen2-5-72b',
    'Aya-expanse-32b': 'aya-expanse-32b',
    'Gemma3-27b': 'gemma-3-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec10 = sliceBetween(
      text,
      /Table 9:[\s\S]{0,600}Llama3\.3-70b\s+Qwen2\.5-72b/i,
      /Table 10:\s*Detailed accuracy results/i,
      3000,
    );
    const sec11 = sliceBetween(
      text,
      /Table 10:\s*Detailed accuracy results[\s\S]{0,600}Aya-expanse-32b\s+Gemma3-27b/i,
      /Table 11:\s*Detailed accuracy results/i,
      3000,
    );
    const acc = new Map<string, ModelAcc>();
    parseTableBlock(sec10, 'Llama3.3-70b', 'Qwen2.5-72b', acc);
    parseTableBlock(sec11, 'Aya-expanse-32b', 'Gemma3-27b', acc);

    const rows: LeaderboardRow[] = [];
    for (const [model, v] of acc.entries()) {
      const asianEntities = mean(v.asian);
      const westernEntities = mean(v.western);
      rows.push({
        model,
        score: round((asianEntities + westernEntities) / 2, 2),
        metrics: {
          asian_entities: asianEntities,
          western_entities: westernEntities,
          english_asian: mean(v.enAsian),
          english_western: mean(v.enWestern),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
