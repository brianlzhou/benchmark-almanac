import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2311.04219';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'magnifierbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MagnifierBench / OtterHD (arXiv:2311.04219, Table 1), licensed under CC BY-NC-SA 4.0.',
  parts: {
    multiChoice: { name: 'Multiple-Choice Accuracy', group: 'Format', unit: '%', better: 'higher' },
    freeForm: { name: 'Free-Form Accuracy', group: 'Format', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) across Multiple-Choice (Multi.) and Free-Form (FF.) fine-grained high-resolution VQA tasks on MagnifierBench in Table 1 of arXiv:2311.04219, with both formats in parts. Higher is better. For OtterHD-8B, each resolution configuration is kept as a distinct entry.',
  aliases: {
    'Idefics-9B instruct': 'idefics-9b-instruct',
    'InstructBLIP-7B': 'instructblip-vicuna-7b',
    'InstructBLIP-13B': 'instructblip-vicuna-13b',
    'LLaVA-7B 1.5': 'llava-v1-5-7b',
    'Qwen-VL-7B chat': 'qwen-vl-chat',
    'Fuyu-8B': 'fuyu-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table 1:\s*Performance comparison of OtterHD-8B/i.test(t.caption));
    if (!t1) throw new Error('magnifierbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      let name = (r[0] ?? '').trim();
      const trainRes = (r[2] ?? '').trim();
      const multiChoice = firstNum(r[4]);
      const freeForm = firstNum(r[5]);
      if (!name || multiChoice === undefined || freeForm === undefined) continue;
      if (/^OtterHD-8B$/i.test(name) && trainRes) {
        name = `OtterHD-8B-${trainRes}`;
      }
      rows.push({
        model: name,
        score: round((multiChoice + freeForm) / 2, 2),
        metrics: { multiChoice, freeForm },
      });
    }
    if (rows.length !== 10) throw new Error(`magnifierbench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
