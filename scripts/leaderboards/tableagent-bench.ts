import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'tableagent-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/huang26cf.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/huang26cf/huang26cf.pdf',
  terms: 'Table 4 from the TableAgent-Bench paper in ICML 2026 (PMLR v306).',
  headline: 'Information Coverage (IC) across sub-questions in multi-turn agentic table QA.',
  stats: {
    avg3Sub: { name: 'Sub-question Avg@3', unit: '%' },
    cq: { name: 'Communication Quality', unit: 'score' },
    avg3: { name: 'Trajectory Avg@3', unit: '%' },
    cr: { name: 'Completion Rate', unit: '%' },
    trr: { name: 'Table Recall Rate', unit: '%' },
    trp: { name: 'Table Precision Rate', unit: '%' },
    toolSuccess: { name: 'Tool Call Success Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 4\.\s*Overall performance comparison on TableAgent-Bench/, /credit for covered scoring points/, 12000);
    const rows: LeaderboardRow[] = [];
    let mode: 'Thinking' | 'Non-thinking' = 'Thinking';
    for (const line of sec.split(/\r?\n/)) {
      if (/Non-Thinking Models/i.test(line)) {
        mode = 'Non-thinking';
        continue;
      }
      if (/^\s*Thinking Models\s*$/i.test(line)) {
        mode = 'Thinking';
        continue;
      }
      const m = line.match(
        /^\s*(.{2,48}?)\s{2,}(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      const name = rawName.replace(/^DeepSeek-V3\.2-Thinking$/i, 'DeepSeek-V3.2');
      const needsSetting = /^(Claude-Haiku-4-5|Mimo-V2-Flash|DeepSeek-V3\.2|Qwen3-(?:32B|14B|8B))$/i.test(name);
      rows.push({
        model: guardSnapshot(name),
        ...(needsSetting ? { setting: mode } : {}),
        score: Number(m[2]),
        metrics: {
          avg3Sub: Number(m[3]),
          cq: Number(m[4]),
          avg3: Number(m[5]),
          cr: Number(m[6]),
          trr: Number(m[8]),
          trp: Number(m[9]),
          toolSuccess: Number(m[10]),
        },
      });
    }
    return rows;
  },
};

export default board;
