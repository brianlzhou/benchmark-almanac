import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.1707.pdf';

// Exact model checkpoints verified in Table 6 (Appendix A).
const MODEL_MAP: Record<string, string> = {
  'Llama 3.2 3B': 'Llama-3.2-3B-Instruct',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Llama 3.3 70B': 'Llama-3.3-70B-Instruct',
  'Mistral Nemo': 'Mistral NeMo',
  'Mistral Large': 'Mistral Large 2 (Nov 2024)',
  'DeepSeek Llama 8B': 'DeepSeek-R1-Distill-Llama-8B',
  'DeepSeek Llama 70B': 'DeepSeek-R1-Distill-Llama-70B',
  'DeepSeek Qwen 7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'DeepSeek Qwen 14B': 'DeepSeek-R1-Distill-Qwen-14B',
  'DeepSeek Qwen 32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'Phi 3.5 mini': 'Phi-3.5-mini-instruct',
  'GLM 4 9B': 'GLM-4-9B-Chat',
  'GPT-4o': 'gpt-4o-2024-11-20',
  'Gemini 2.0 Flash': 'Gemini 2.0 Flash (Feb 2025)',
};

const board: Leaderboard = {
  benchmark: 'sync-long-context',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1707/',
  feed: FEED,
  terms: 'Table 7 from the SYNC EMNLP 2025 paper (2025.emnlp-main.1707, ACL Anthology, CC BY 4.0).',
  headline: 'Mean accuracy (%) averaged across all six SYNC synthetic long-context tasks and three context lengths (32K, 64K, and 128K) from Table 7, with per-task and per-length averages in parts.',
  parts: {
    connectedNodes: { name: 'Connected Nodes', group: 'Task' },
    shortestPath: { name: 'Shortest Path', group: 'Task' },
    longestPath: { name: 'Longest Path', group: 'Task' },
    singleHopTrans: { name: 'Single-hop Translation', group: 'Task' },
    multiHopTrans: { name: 'Multi-hop Translation', group: 'Task' },
    letterCover: { name: 'Letter Cover', group: 'Task' },
    len32k: { name: '32K Context', group: 'Context length' },
    len64k: { name: '64K Context', group: 'Context length' },
    len128k: { name: '128K Context', group: 'Context length' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t6Idx = text.indexOf('Table 6: Information about the models');
    if (t6Idx < 0) throw new Error('sync-long-context: Table 6 anchor not found');
    const sec = sliceBetween(
      text.slice(t6Idx),
      /Connected Nodes\s+Shortest Path\s+Longest Path/,
      /Table 7:\s*Performance of all models on the synthetic tasks in SYNC/,
      6000,
    );

    const byModel = new Map<string, { block1?: number[]; block2?: number[] }>();
    const order: string[] = [];
    let block = 1;
    for (const line of sec.split(/\r?\n/)) {
      if (/Single-hop Translation/.test(line)) {
        block = 2;
        continue;
      }
      const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 9 || nums.some((n) => !Number.isFinite(n))) continue;
      let rec = byModel.get(label);
      if (!rec) {
        rec = {};
        byModel.set(label, rec);
        order.push(label);
      }
      if (block === 1) rec.block1 = nums;
      else rec.block2 = nums;
    }

    const rows: LeaderboardRow[] = [];
    for (const label of order) {
      const rec = byModel.get(label)!;
      if (!rec.block1 || !rec.block2) continue;
      const b1 = rec.block1;
      const b2 = rec.block2;
      const all = [...b1, ...b2];
      const avg = round(all.reduce((a, b) => a + b, 0) / 18, 2);
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: avg,
        metrics: {
          connectedNodes: round((b1[0] + b1[1] + b1[2]) / 3, 2),
          shortestPath: round((b1[3] + b1[4] + b1[5]) / 3, 2),
          longestPath: round((b1[6] + b1[7] + b1[8]) / 3, 2),
          singleHopTrans: round((b2[0] + b2[1] + b2[2]) / 3, 2),
          multiHopTrans: round((b2[3] + b2[4] + b2[5]) / 3, 2),
          letterCover: round((b2[6] + b2[7] + b2[8]) / 3, 2),
          len32k: round((b1[0] + b1[3] + b1[6] + b2[0] + b2[3] + b2[6]) / 6, 2),
          len64k: round((b1[1] + b1[4] + b1[7] + b2[1] + b2[4] + b2[7]) / 6, 2),
          len128k: round((b1[2] + b1[5] + b1[8] + b2[2] + b2[5] + b2[8]) / 6, 2),
        },
      });
    }
    if (rows.length < 14) throw new Error(`sync-long-context: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
