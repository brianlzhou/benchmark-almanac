import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1000.pdf';

function normalizeModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const mMode = s.match(/^(.+?)\s*\((non-thinking|thinking)\)$/i);
  if (mMode) {
    return { model: guardSnapshot(mMode[1].trim()), setting: mMode[2].toLowerCase() };
  }
  const map: Record<string, string> = {
    'Kimi-VL-A3B-Instruct': 'Kimi-VL-A3B-Instruct',
    'Kimi-VL-A3B-Thinking': 'Kimi-VL-A3B-Thinking',
    'ERNIE-4.5-VL-28B-A3B': 'ERNIE-4.5-VL-28B-A3B',
    'ERNIE-4.5-VL-28B-A3B-Thinking': 'ERNIE-4.5-VL-28B-A3B-Thinking',
    'GLM-4.1V-9B-Thinking': 'GLM-4.1V-9B-Thinking',
    'Qwen3-VL-8B-Instruct': 'Qwen3-VL-8B-Instruct',
    'Qwen3-VL-8B-Thinking': 'Qwen3-VL-8B-Thinking',
    'Qwen3-VL-235B-A22B-Instruct': 'Qwen3-VL-235B-A22B-Instruct',
    'Qwen3-VL-235B-A22B-Thinking': 'Qwen3-VL-235B-A22B-Thinking',
    'Llama-3.2-11B-Vision-Instruct': 'Llama-3.2-11B-Vision-Instruct',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'cfmme',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1000/',
  feed: FEED,
  terms: 'Table 3 from the CFMME ACL 2026 paper (2026.acl-long.1000, ACL Anthology, CC BY 4.0).',
  headline: 'Overall QA average accuracy (%) across Knowledge and Application assessments on CFMME from Table 3, with Knowledge F1 in stats.',
  parts: {
    knowledgeAcc: { name: 'Knowledge Assessment', group: 'Task', unit: '%' },
    applicationAcc: { name: 'Application Assessment', group: 'Task', unit: '%' },
  },
  stats: {
    knowledgeF1: { name: 'Knowledge F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Knowledge\s+Application/, /Table 3:\s*Overall comparison on question answering/, 4500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s*$/,
      );
      if (!m) continue;
      const { model, setting } = normalizeModel(m[1]);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(Number(m[2]), 2),
        metrics: {
          knowledgeAcc: round(Number(m[3]), 2),
          knowledgeF1: round(Number(m[4]), 2),
          applicationAcc: round(Number(m[5]), 2),
        },
      });
    }

    if (rows.length < 16) throw new Error(`cfmme: expected 16 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
