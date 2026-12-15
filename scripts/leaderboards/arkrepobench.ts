import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.969.pdf';

const MODEL_MAP: Record<string, string> = {
  'DeepSeekCoder-1.3B': 'DeepSeek Coder 1.3B',
  'DeepSeekCoder-7B': 'DeepSeek Coder 6.7B',
  'Qwen2.5-Coder-0.5B': 'Qwen2.5-Coder-0.5B',
  'Qwen2.5-Coder-1.5B': 'Qwen2.5-Coder (1.5B)',
  'Qwen2.5-Coder-7B': 'Qwen2.5-Coder (7B)',
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'Gemini 2.5-Flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'Claude 3.5 Haiku': 'Claude 3.5 Haiku',
};

const board: Leaderboard = {
  benchmark: 'arkrepobench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.969/',
  feed: FEED,
  terms: 'Table 3 from the ArkRepoBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports Exact Match across Random Span, Atomic API, and Extended API completion separately, so this is their plain mean.',
  parts: {
    randomSpan: 'Random Span (EM)',
    atomicApi: 'Atomic API (EM)',
    extendedApi: 'Extended API (EM)',
  },
  stats: {
    avgEs: { name: 'Mean Edit Similarity', unit: '%', better: 'higher' },
    randomSpanEs: { name: 'Random Span Edit Similarity', unit: '%', better: 'higher' },
    atomicApiEs: { name: 'Atomic API Edit Similarity', unit: '%', better: 'higher' },
    extendedApiEs: { name: 'Extended API Edit Similarity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Random Span\s+Atomic API\s+Extended API/,
      /Table 3:\s*Cross-benchmark comparison/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const rEm = Number(m[2]);
      const rEs = Number(m[3]);
      const aEm = Number(m[4]);
      const aEs = Number(m[5]);
      const eEm = Number(m[6]);
      const eEs = Number(m[7]);
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      const setting = rawModel === 'Gemini 2.5-Flash' ? 'no thinking' : undefined;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((rEm + aEm + eEm) / 3, 2),
        metrics: {
          randomSpan: rEm,
          atomicApi: aEm,
          extendedApi: eEm,
          avgEs: round((rEs + aEs + eEs) / 3, 2),
          randomSpanEs: rEs,
          atomicApiEs: aEs,
          extendedApiEs: eEs,
        },
      });
    }
    return rows;
  },
};

export default board;
