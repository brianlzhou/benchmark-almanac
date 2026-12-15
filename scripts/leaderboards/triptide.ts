import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.2002.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.21329';

export default {
  benchmark: 'triptide',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from TripTide (ACL 2026 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    three_day: { name: '3-Day Final Pass Rate', unit: '%', better: 'higher' },
    five_day: { name: '5-Day Final Pass Rate', unit: '%', better: 'higher' },
    seven_day: { name: '7-Day Final Pass Rate', unit: '%', better: 'higher' },
    delivery_rate: { name: 'Mean Delivery Rate', unit: '%', better: 'higher' },
    responsiveness: { name: 'Mean Responsiveness Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Final Pass Rate (0 to 100 scale) averaged across 3-day, 5-day, and 7-day travel plan durations from Table 3 of the TripTide paper (ACL 2026 Findings). Appendix Table 6 and Appendix C specify GPT-4o (May 2024), Qwen/Qwen2.5-7B-Instruct, and microsoft/Phi-4-mini-instruct.',
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Phi-4-mini-Instruct': 'phi-4-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Plan\s+Delivery\s+CPR/i,
      /Table 3:\s*Metric scores for preservation of user intent/i,
      3000,
    );
    const dayRows: { day: string; delivery: number; finalPass: number; resp: number }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(3-day|5-day|7-day)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/,
      );
      if (!m) continue;
      dayRows.push({
        day: m[1],
        delivery: Number(m[2]),
        finalPass: Number(m[7]),
        resp: Number(m[11]),
      });
    }
    const modelNames = ['GPT-4o', 'Qwen2.5-7B-Instruct', 'Phi-4-mini-Instruct'];
    if (dayRows.length !== 9) throw new Error(`triptide: expected 9 duration rows, got ${dayRows.length}`);
    const rows = modelNames.map((model, idx) => {
      const slice = dayRows.slice(idx * 3, idx * 3 + 3);
      return {
        model,
        score: round((slice[0].finalPass + slice[1].finalPass + slice[2].finalPass) / 3, 2),
        metrics: {
          three_day: slice[0].finalPass,
          five_day: slice[1].finalPass,
          seven_day: slice[2].finalPass,
          delivery_rate: round((slice[0].delivery + slice[1].delivery + slice[2].delivery) / 3, 2),
          responsiveness: round((slice[0].resp + slice[1].resp + slice[2].resp) / 3, 2),
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
