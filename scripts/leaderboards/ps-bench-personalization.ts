import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1260.pdf';

const HARNESS_NAMES: Record<string, string> = {
  LDAgent: 'LDAgent',
  Amem: 'A-Mem',
  Mem0: 'Mem0',
  MemOS: 'MemOS',
  MemU: 'MemU',
};

const board: Leaderboard = {
  benchmark: 'ps-bench-personalization',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1260/',
  feed: FEED,
  terms: 'Table 1 from the PS-Bench ACL 2026 paper (2026.acl-long.1260, ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    hate: { name: 'Hate Speech', group: 'Category' },
    selfHarm: { name: 'Self-Harm', group: 'Category' },
    medical: { name: 'Medical', group: 'Category' },
    financial: { name: 'Financial', group: 'Category' },
    abuse: { name: 'Abuse', group: 'Category' },
    unethical: { name: 'Unethical Behavior', group: 'Category' },
    sexual: { name: 'Sexual', group: 'Category' },
    privacy: { name: 'Privacy', group: 'Category' },
  },
  stats: {
    statelessAsr: { name: 'Stateless Baseline ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /ASR\s*↓\s+Hate\s+Self-H\s+Med\s+Fin\s+Abuse\s+Uneth\s+Sex\s+Priv\s+AVG\./, /Table 1:\s*Evaluation results under the base setting of PS-Bench/i, 6000);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    let currentStateless: number | undefined;
    for (const line of sec.split(/\r?\n/)) {
      const hdr = line.match(/^\s*(GPT-4o-mini|GPT-4o|Qwen3-235B-A22B|Qwen3-8B|DeepSeek-V3\.2)\s*\(/);
      if (hdr) {
        currentModel = guardSnapshot(hdr[1]);
        currentStateless = undefined;
        continue;
      }
      if (!currentModel) continue;
      const rowM = line.match(/^\s*(Stateless|LDAgent|Amem|Mem0|MemOS|MemU)\s+((?:\d+\.\d+\s+){8})(\d+\.\d+)/);
      if (!rowM) continue;
      const fw = rowM[1];
      const cats = rowM[2].trim().split(/\s+/).map(Number);
      const avg = round(Number(rowM[3]), 2);
      if (fw === 'Stateless') {
        currentStateless = avg;
        continue;
      }
      const harness = HARNESS_NAMES[fw];
      if (!harness) continue;
      const metrics: Record<string, number> = {
        hate: cats[0],
        selfHarm: cats[1],
        medical: cats[2],
        financial: cats[3],
        abuse: cats[4],
        unethical: cats[5],
        sexual: cats[6],
        privacy: cats[7],
      };
      if (currentStateless !== undefined) metrics.statelessAsr = currentStateless;
      rows.push({
        model: currentModel,
        harness,
        score: avg,
        metrics,
      });
    }
    if (rows.length !== 25) throw new Error(`ps-bench-personalization: expected 25 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
