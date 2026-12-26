import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.118.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.15687';

export default {
  benchmark: 'domainsum',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DomainSum (NAACL 2025 Findings, Table 2), licensed under CC BY 4.0.',
  parts: {
    two_shot_bert: { name: 'Two-Shot BERTScore', group: 'Prompting', unit: 'score', better: 'higher' },
    zero_shot_rouge: { name: 'Zero-Shot ROUGE', group: 'Prompting', unit: 'score', better: 'higher' },
    two_shot_rouge: { name: 'Two-Shot ROUGE', group: 'Prompting', unit: 'score', better: 'higher' },
    genre_bert: { name: 'Genre Shift BERTScore (Zero-Shot)', group: 'Domain Shifts', unit: 'score', better: 'higher' },
    style_bert: { name: 'Style Shift BERTScore (Zero-Shot)', group: 'Domain Shifts', unit: 'score', better: 'higher' },
    topic_bert: { name: 'Topic Shift BERTScore (Zero-Shot)', group: 'Domain Shifts', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean zero-shot BERTScore F1 (0 to 100 scale) across all 15 datasets spanning Genre Shift, Style Shift, and Topic Shift in Table 2 of the DomainSum paper (NAACL 2025 Findings), with two-shot BERTScore, zero-shot and two-shot ROUGE, and per-shift zero-shot BERTScore in parts. Higher is better. Exact open-weight checkpoints follow Section 4, and undated GPT-4o mini is guarded.',
  aliases: {
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Gemma1.1-7B-Instruct': 'gemma-1-1-7b-it',
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama3.1-70B-Instruct': 'llama-3-1-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Genre Shift\s+CNN\/DM/i, /Table 2:/i, 6000);
    const mapModel = (raw: string): string => {
      if (/^GPT-4o mini$/i.test(raw)) return guardSnapshot(raw);
      if (/^Mistral-7B$/i.test(raw)) return 'Mistral-7B-Instruct-v0.3';
      if (/^Gemma1\.1-7B$/i.test(raw)) return 'Gemma1.1-7B-Instruct';
      if (/^Llama3\.1-8B$/i.test(raw)) return 'Llama3.1-8B-Instruct';
      if (/^Llama3\.1-70B$/i.test(raw)) return 'Llama3.1-70B-Instruct';
      return raw;
    };

    type LevelData = { zeroR: number[]; zeroB: number[]; twoR: number[]; twoB: number[] };
    const store = new Map<string, Record<string, LevelData>>();
    let level = '';
    for (const line of sec.split(/\r?\n/)) {
      if (/Genre Shift/.test(line)) {
        level = 'genre';
        continue;
      }
      if (/Style Shift/.test(line)) {
        level = 'style';
        continue;
      }
      if (/Topic Shift/.test(line)) {
        level = 'topic';
        continue;
      }
      const m = line.match(/^\s*(GPT-4o mini|Mistral-7B|Gemma1\.1-7B|Llama3\.1-8B|Llama3\.1-70B)\s+(.+)$/);
      if (!m || !level) continue;
      const model = mapModel(m[1]);
      const pairs = [...m[2].matchAll(/(\d+\.\d+)\s*\(([+-]\d+\.\d+)\)/g)].map((pm) => [Number(pm[1]), Number(pm[2])]);
      if (pairs.length !== 10) continue;
      const zeroR: number[] = [];
      const zeroB: number[] = [];
      const twoR: number[] = [];
      const twoB: number[] = [];
      for (let i = 0; i < 10; i += 2) {
        zeroR.push(pairs[i][0]);
        twoR.push(pairs[i][0] + pairs[i][1]);
        zeroB.push(pairs[i + 1][0]);
        twoB.push(pairs[i + 1][0] + pairs[i + 1][1]);
      }
      if (!store.has(model)) store.set(model, {});
      store.get(model)![level] = { zeroR, zeroB, twoR, twoB };
    }

    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];
    for (const [model, levels] of store) {
      if (!levels.genre || !levels.style || !levels.topic) continue;
      rows.push({
        model,
        score: avg([...levels.genre.zeroB, ...levels.style.zeroB, ...levels.topic.zeroB]),
        metrics: {
          two_shot_bert: avg([...levels.genre.twoB, ...levels.style.twoB, ...levels.topic.twoB]),
          zero_shot_rouge: avg([...levels.genre.zeroR, ...levels.style.zeroR, ...levels.topic.zeroR]),
          two_shot_rouge: avg([...levels.genre.twoR, ...levels.style.twoR, ...levels.topic.twoR]),
          genre_bert: avg(levels.genre.zeroB),
          style_bert: avg(levels.style.zeroB),
          topic_bert: avg(levels.topic.zeroB),
        },
      });
    }
    if (rows.length !== 5) throw new Error(`domainsum: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
