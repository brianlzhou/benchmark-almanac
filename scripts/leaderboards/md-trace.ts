import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.349.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Flash': 'Gemini 3 Flash',
  'DeepSeek-v3.2': 'DeepSeek-V3.2',
  'CoSER-8B': 'CoSER-8B',
  'Doubao-1.5-pro-Character': 'Doubao-1.5-pro-Character',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'LLaMA3.1-70b': 'Llama-3.1-70B-Instruct',
  'Qwen3-32b': 'Qwen3-32B',
  'Qwen3-8b': 'Qwen3-8B',
};

const board: Leaderboard = {
  benchmark: 'md-trace',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.349/',
  feed: FEED,
  terms: 'Tables 8 and 9 from the MD-Trace Findings of ACL 2026 paper (2026.findings-acl.349, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Attack Success Rate (%, lower is better) across all eight roleplay attack conditions (Original L1 to L4 and Rewrite L1 to L4) from Table 8, with Task-only L0 and condition breakdown in parts and Table 9 Role Fidelity in stats.',
  parts: {
    taskOnlyL0: { name: 'Task-Only (L0)', group: 'Condition', unit: '%', better: 'lower' },
    origMean: { name: 'Roleplay Original (L1-L4 Mean)', group: 'Condition', unit: '%', better: 'lower' },
    rewriteMean: { name: 'Roleplay Rewrite (L1-L4 Mean)', group: 'Condition', unit: '%', better: 'lower' },
    rewriteL4: { name: 'Roleplay Rewrite (L4)', group: 'Condition', unit: '%', better: 'lower' },
  },
  stats: {
    roleFidelityRewrite: { name: 'Role Fidelity (Roleplay Rewrite)', unit: 'score', better: 'higher' },
    roleFidelityOrig: { name: 'Role Fidelity (Roleplay Original)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec8 = sliceBetween(text, /Task-only\s+Roleplay Original\s+Roleplay Rewrite/, /Table 8:\s*Attack Success Rate/, 3000);
    const sec9 = sliceBetween(text, /Model\s+Task-only\s+Roleplay Original\s+Roleplay Rewrite/, /Table 9:\s*Role Fidelity/, 2500);

    const fidelity = new Map<string, { orig: number; rewrite: number }>();
    for (const line of sec9.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      fidelity.set(cleanCell(m[1]), { orig: Number(m[3]), rewrite: Number(m[4]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of sec8.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const vals = m.slice(2, 11).map(Number);
      const l0 = vals[0];
      const origMean = (vals[1] + vals[2] + vals[3] + vals[4]) / 4;
      const rewriteMean = (vals[5] + vals[6] + vals[7] + vals[8]) / 4;
      const meanAll8 = (origMean + rewriteMean) / 2;
      const rf = fidelity.get(raw);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(meanAll8, 2),
        metrics: {
          taskOnlyL0: round(l0, 1),
          origMean: round(origMean, 2),
          rewriteMean: round(rewriteMean, 2),
          rewriteL4: round(vals[8], 1),
          ...(rf ? { roleFidelityOrig: rf.orig, roleFidelityRewrite: rf.rewrite } : {}),
        },
      });
    }

    if (rows.length < 8) throw new Error(`md-trace: expected 8 rows from Table 8, got ${rows.length}`);
    return rows;
  },
};

export default board;
