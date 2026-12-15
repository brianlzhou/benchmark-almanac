import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1669.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'GPT-4.1': 'GPT-4.1',
  'Qwen3-Max': 'Qwen3-Max',
  'Gemma-3-27B': 'Gemma 3 27B',
  'Qwen3-Next-80B-A3B': 'Qwen3-Next-80B-A3B',
  'Qwen3-30B-A3B': 'Qwen3-30B-A3B',
  'Qwen3-4B': 'Qwen3-4B',
};

const board: Leaderboard = {
  benchmark: 'shopping-companion-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1669/',
  feed: FEED,
  terms: 'Table 2 from the ShoppingCompanionBench Findings of EMNLP 2026 paper (2026.findings-emnlp.1669, ACL Anthology, CC BY 4.0).',
  parts: {
    singleSucc: { name: 'Single Product Success', group: 'Task', unit: '%' },
    addonSucc: { name: 'Add-on Deals Success', group: 'Task', unit: '%' },
  },
  stats: {
    avgAcc: { name: 'Average Grounding Accuracy', unit: '%', better: 'higher' },
    singleAcc: { name: 'Single Product Grounding Accuracy', unit: '%', better: 'higher' },
    addonAcc: { name: 'Add-on Deals Grounding Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Single Product\s+Add-on Deals\s+Average/, /Table 2:\s*Main results on/, 3500);
    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];

    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(
        /^\s*(?:(?:Closed|Open|Ours)\s+)?([A-Za-z0-9.\- +()&]*?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      let raw = cleanCell(m[1]);
      if (!raw || raw === 'Ours') {
        const prev = cleanCell(lines[i - 1] ?? '').replace(/^(?:Closed|Open|Ours)\s+/, '');
        const next = cleanCell(lines[i + 1] ?? '');
        raw = cleanCell(`${prev} ${next}`);
      }
      if (!raw || /^Category/i.test(raw)) continue;
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      rows.push({
        model,
        score: round(Number(m[7]), 1),
        metrics: {
          singleAcc: round(Number(m[2]), 1),
          singleSucc: round(Number(m[3]), 1),
          addonAcc: round(Number(m[4]), 1),
          addonSucc: round(Number(m[5]), 1),
          avgAcc: round(Number(m[6]), 1),
        },
      });
    }

    if (rows.length < 13) throw new Error(`shopping-companion-bench: expected 13 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
