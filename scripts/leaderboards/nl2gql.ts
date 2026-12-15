import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2024.emnlp-industry.117.pdf';

// Separate base llama-3-8b from llama-3-8b-instruct explicitly (both appear side by side in Tables 2 to 4).
const MODEL_MAP: Record<string, string> = {
  'llama-3-8b': 'Llama-3-8B-Base',
  'llama-3-8b-instruct': 'Llama-3-8B-Instruct',
  'mistral-7b-v0-1': 'Mistral-7B-v0.1',
};

const board: Leaderboard = {
  benchmark: 'nl2gql',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-industry.117/',
  feed: FEED,
  terms: 'Tables 2, 3, and 4 from the NL2GQL EMNLP 2024 Industry paper (2024.emnlp-industry.117, ACL Anthology, CC BY 4.0).',
  headline: 'Two-shot overall GraphQL query execution accuracy (%) on the 957-query NL2GQL test set from Table 4, with two-shot query category accuracies in parts and zero-shot overall (Table 2), one-shot overall (Table 3), and two-shot context length error rate in stats.',
  parts: {
    aliasCat: { name: 'Alias', group: 'Query Category', unit: '%' },
    multiType: { name: 'Multi Type', group: 'Query Category', unit: '%' },
    multiEndpoint: { name: 'Multi-endpoint', group: 'Query Category', unit: '%' },
    filterCat: { name: 'Filter', group: 'Query Category', unit: '%' },
    zeroHop: { name: 'Zero Hop', group: 'Query Category', unit: '%' },
    oneHop: { name: 'One Hop', group: 'Query Category', unit: '%' },
    twoHops: { name: 'Two Hops', group: 'Query Category', unit: '%' },
    fragmentCat: { name: 'Fragment', group: 'Query Category', unit: '%' },
  },
  stats: {
    zeroShotOverall: { name: 'Zero-Shot Overall Accuracy (Table 2)', unit: '%', better: 'higher' },
    oneShotOverall: { name: 'One-Shot Overall Accuracy (Table 3)', unit: '%', better: 'higher' },
    lengthError: { name: 'Two-Shot Context Length Error Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(
      text,
      /Model\s+Alias\s+Multi Type\s+Multi-endpoint/,
      /Table 2:\s*Performance of LLMs on test dataset in zero shot setting/i,
      3000,
    );
    const t3 = sliceBetween(
      text,
      /Table 2:\s*Performance of LLMs on test dataset in zero shot setting/i,
      /Table 3:\s*Performance of LLMs on test dataset in one shot setting/i,
      3000,
    );
    const t4 = sliceBetween(
      text,
      /Table 3:\s*Performance of LLMs on test dataset in one shot setting/i,
      /Table 4:\s*Performance of LLMs on test dataset in two shots setting/i,
      3000,
    );

    const rowRe = /^\s*([a-z0-9][a-z0-9\-]+)\s+((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s*$/;
    const parseTbl = (sec: string) => {
      const m = new Map<string, number[]>();
      for (const line of sec.split(/\r?\n/)) {
        const hit = line.match(rowRe);
        if (!hit) continue;
        const vals = hit[2].trim().split(/\s+/).map(Number);
        if (vals.length === 10) m.set(hit[1], vals);
      }
      return m;
    };

    const zeroMap = parseTbl(t2);
    const oneMap = parseTbl(t3);
    const twoMap = parseTbl(t4);

    const rows: LeaderboardRow[] = [];
    for (const [rawName, vals] of twoMap) {
      const [aliasCat, multiType, multiEndpoint, filterCat, zeroHop, oneHop, twoHops, fragmentCat, lengthError, overall] = vals;
      const metrics: Record<string, number> = {
        aliasCat,
        multiType,
        multiEndpoint,
        filterCat,
        zeroHop,
        oneHop,
        twoHops,
        fragmentCat,
        lengthError,
      };
      const z = zeroMap.get(rawName);
      if (z) metrics.zeroShotOverall = z[9];
      const o = oneMap.get(rawName);
      if (o) metrics.oneShotOverall = o[9];
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: overall,
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`nl2gql: expected 11 rows from Tables 2-4, got ${rows.length}`);
    return rows;
  },
};

export default board;
