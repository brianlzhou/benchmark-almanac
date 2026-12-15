import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1676.pdf';

const MODEL_MAP: Record<string, string> = {
  'Llama-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-30B-A3B': 'Qwen3-30B-A3B',
  'Qwen2.5-72B-Instruct': 'Qwen2.5-72B-Instruct',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Gemini-2.5-Flash': 'Gemini 2.5 Flash',
  'GPT-4o-mini': 'GPT-4o-mini',
  'GPT-4o': 'GPT-4o',
};

const board: Leaderboard = {
  benchmark: 'apollo',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1676/',
  feed: FEED,
  terms: 'Table 1 from the APOLLO Findings of ACL 2026 paper (2026.findings-acl.1676, ACL Anthology, CC BY 4.0).',
  headline: 'Mean preference-following accuracy (%) averaged across 2k, 4k, 8k, and 12k interaction-history lengths under the Function Calling framework (Table 1), with per-length accuracy in parts and mean F1 in stats.',
  parts: {
    ctx2k: { name: '2k Context Length', unit: '%' },
    ctx4k: { name: '4k Context Length', unit: '%' },
    ctx8k: { name: '8k Context Length', unit: '%' },
    ctx12k: { name: '12k Context Length', unit: '%' },
  },
  stats: {
    meanF1: { name: 'Mean Tool-Call F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /2k\s+4k\s+8k\s+12k/,
      /Table 1:\s*Performance of different models on APOLLO/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    const hybridModels = new Set(['Qwen3-8B', 'Qwen3-30B-A3B']);
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const isThink = /\(think\)$/i.test(raw);
      const baseRaw = raw.replace(/\s*\(think\)$/i, '').trim();
      const model = guardSnapshot(MODEL_MAP[baseRaw] ?? baseRaw);
      const setting = isThink ? 'thinking' : hybridModels.has(baseRaw) ? 'non-thinking' : undefined;
      const nums = m.slice(2, 10).map((s) => round(Number(s) * 100, 2));
      // Acc/F1 pairs for 2k (0,1), 4k (2,3), 8k (4,5), 12k (6,7)
      const accs = [nums[0], nums[2], nums[4], nums[6]];
      const f1s = [nums[1], nums[3], nums[5], nums[7]];
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(accs.reduce((a, b) => a + b, 0) / 4, 2),
        metrics: {
          ctx2k: accs[0],
          ctx4k: accs[1],
          ctx8k: accs[2],
          ctx12k: accs[3],
          meanF1: round(f1s.reduce((a, b) => a + b, 0) / 4, 2),
        },
      });
    }
    if (rows.length < 10) throw new Error('APOLLO Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
