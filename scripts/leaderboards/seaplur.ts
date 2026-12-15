// SEAPlur evaluates LLM alignment with pluralistic human values across Indonesia, Myanmar, Vietnam, and Laos
// in native languages over 1,000 test scenarios. Table 3 reports Overall Accuracy (OA) and Non-Neutral Accuracy (NNA)
// per country and overall average across 28 models (including 6 SEAPlur-fine-tuned variants).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1932.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Deepseek-v\.4-Pro$/i.test(s)) return 'DeepSeek-V4-Pro';
  if (/^Kimi-k2\.6$/i.test(s)) return 'Kimi K2.6';
  if (/^Gemini-3\.1-Pro$/i.test(s)) return 'Gemini 3.1 Pro';
  if (/^Claude-Sonnet-4\.6$/i.test(s)) return 'Claude Sonnet 4.6';
  if (/^Gemma-4-31B-IT$/i.test(s)) return 'Gemma 4 31B IT';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'seaplur',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1932/',
  feed: FEED,
  terms: 'Table 3 from the SEAPlur Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  parts: {
    indonesia: { name: 'Indonesia', unit: '%' },
    myanmar: { name: 'Myanmar', unit: '%' },
    vietnam: { name: 'Vietnam', unit: '%' },
    laos: { name: 'Laos', unit: '%' },
  },
  stats: {
    nna: {
      name: 'Non-Neutral Accuracy (NNA)',
      unit: '%',
      better: 'higher',
      note: 'Average agreement accuracy on scenarios with non-neutral human consensus across the four countries.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Indonesia\s+Myanmar\s+Vietnam\s+Laos\s+Average/,
      /Table 3:\s*Performance comparison of LLMs across Southeast Asian languages\./,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^(?:(?:API|Open|Baseline|SEAPlur)\s+)?([A-Za-z][A-Za-z0-9._-]+)\s+((?:0\.\d{3}\s+){9}0\.\d{3})$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const vals = m[2].trim().split(/\s+/).map((x) => round(Number(x) * 100, 2));
      rows.push({
        model,
        score: vals[8],
        metrics: {
          indonesia: vals[0],
          myanmar: vals[2],
          vietnam: vals[4],
          laos: vals[6],
          nna: vals[9],
        },
      });
    }
    if (rows.length < 25) throw new Error(`seaplur: expected >= 25 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
