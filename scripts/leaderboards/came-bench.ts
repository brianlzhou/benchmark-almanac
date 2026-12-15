import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.584.pdf';

const LONG_CTX_MAP: Record<string, string> = {
  'DeepSeek V3.1 (128k)': 'DeepSeek-V3.1',
  'Qwen3 (256k)': 'Qwen3-235B-A22B-Instruct-2507',
  'GPT-4o-mini (128k)': 'GPT-4o-mini (snapshot unspecified)',
  'GPT-4.1-mini (1M)': 'GPT-4.1-mini',
  'GPT-5-mini (400k)': 'GPT-5 mini',
};

const RAG_EMBED_BLENDS: Record<string, { model: string; models: string[] }> = {
  'Qwen 8B': { model: 'Qwen3-Embedding-8B + GPT-5 mini', models: ['Qwen3-Embedding-8B', 'GPT-5 mini'] },
  'text-embedding-3-small': { model: 'text-embedding-3-small + GPT-5 mini', models: ['text-embedding-3-small', 'GPT-5 mini'] },
  'text-embedding-3-large': { model: 'text-embedding-3-large + GPT-5 mini', models: ['text-embedding-3-large', 'GPT-5 mini'] },
};

const board: Leaderboard = {
  benchmark: 'came-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.584/',
  feed: FEED,
  terms: 'Table 1 from the CAME-Bench Findings of ACL 2026 paper (2026.findings-acl.584, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean answer-set Macro-F1 (0 to 1) across CAME-Bench Small, Medium, and Large subsets from Table 1, with subset Macro-F1 in parts and mean Macro-Precision in stats.',
  harnesses: 'system',
  parts: {
    f1S: { name: 'Small (N=144)', group: 'Subset Size', unit: 'score' },
    f1M: { name: 'Medium (N=168)', group: 'Subset Size', unit: 'score' },
    f1L: { name: 'Large (N=61)', group: 'Subset Size', unit: 'score' },
  },
  stats: {
    precMean: { name: 'Mean Macro-Precision', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Long Context Agents/, /Table 1:\s*Performance on CAME-Bench/, 4000);
    const rows: LeaderboardRow[] = [];
    let section: 'long' | 'embed' | 'struct' = 'long';

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Embedding RAG Agents/i.test(line)) { section = 'embed'; continue; }
      if (/^\s*Structure-Augmented RAG Agents/i.test(line)) { section = 'struct'; continue; }
      const m = line.match(
        /^\s*(.+?)\s+(\d\.\d{3})[†*]?\s+(\d\.\d{3})[†*]?\s+(\d\.\d{3})[†*]?\s+(\d\.\d{3})[†*]?\s+(\d\.\d{3})[†*]?\s+(\d\.\d{3})[†*]?\s+\d\.\d{3}\s+\d\.\d{3}\s+\d\.\d{3}\s+\d\.\d{3}\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const precS = Number(m[2]), f1S = Number(m[3]);
      const precM = Number(m[4]), f1M = Number(m[5]);
      const precL = Number(m[6]), f1L = Number(m[7]);
      const score = round((f1S + f1M + f1L) / 3, 4);
      const metrics = { f1S, f1M, f1L, precMean: round((precS + precM + precL) / 3, 4) };

      if (section === 'long') {
        rows.push({
          model: LONG_CTX_MAP[raw] ?? guardSnapshot(raw),
          setting: 'Long context',
          score,
          metrics,
        });
      } else if (section === 'embed') {
        const blend = RAG_EMBED_BLENDS[raw];
        rows.push({
          model: blend ? blend.model : raw,
          ...(blend ? { models: blend.models } : {}),
          score,
          metrics,
        });
      } else {
        const harness = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
        rows.push({
          model: 'GPT-5 mini',
          setting: 'medium',
          harness,
          score,
          metrics,
        });
      }
    }

    if (rows.length < 14) throw new Error(`came-bench: expected 14 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
