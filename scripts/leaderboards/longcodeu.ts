import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string, size: string): string {
  const s = cleanCell(raw);
  if (/^Qwen2\.5-Coder$/i.test(s)) return 'Qwen2.5-Coder-7B-Instruct';
  if (/^DeepSeek-Coder-V2$/i.test(s)) return 'DeepSeek-Coder-V2-Lite-Instruct';
  if (/^CodeLlama$/i.test(s)) return 'CodeLlama-34B-Instruct';
  if (/^Phi-3\.5$/i.test(s)) return 'Phi-3.5-mini-instruct';
  if (/^Mistral-v0\.3$/i.test(s)) return 'Mistral-7B-Instruct-v0.3';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'longcodeu',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.1324/',
  feed: 'https://aclanthology.org/2025.acl-long.1324.pdf',
  terms: 'Table 3 from the LongCodeU paper in ACL 2025 (CC BY 4.0).',
  headline: 'Average recall-based score (#Avg) across eight long-context code understanding tasks.',
  stats: {
    cuP: { name: 'Code Unit Perception', unit: '%' },
    cuSa: { name: 'Code Unit Semantic Analysis', unit: '%' },
    cuDfa: { name: 'Code Unit Data Flow Analysis', unit: '%' },
    ldu: { name: 'Long-Distance Dependency Understanding', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /#Param\s+Context Size\s+CU_P/, /Code Unit Perception\s+Code Unit Data Flow Analysis/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(–|-|\d+(?:\.\d+)?B)\s+\d+K\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: normalizeModel(name, m[2]),
        score: Number(m[11]),
        metrics: {
          cuP: Number(m[3]),
          cuSa: Number(m[4]),
          cuDfa: Number(m[5]),
          ldu: Number(m[10]),
        },
      });
    }
    return rows;
  },
};

export default board;
