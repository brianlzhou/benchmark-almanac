import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-Omni-Think|30B-A3B': 'Qwen3-Omni-30B-A3B-Thinking',
  'Qwen3-Omni-Instruct|30B-A3B': 'Qwen3-Omni-30B-A3B-Instruct',
  'Qwen2.5-Omni|7B': 'Qwen2.5-Omni-7B',
  'MiniCPM-o 4.5|9B': 'MiniCPM-o 4.5',
};

const board: Leaderboard = {
  benchmark: 'odu-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.21392',
  feed: 'https://arxiv.org/html/2609.21392',
  terms: 'Table 3 from the ODU-Bench paper (arXiv:2609.21392, CC BY 4.0).',
  headline: 'Audio-Only average accuracy across all 14 native multimodal and audio models from Table 3, with Audio-Visual average accuracy in stats.',
  stats: {
    audioVisualAvg: { name: 'Audio-Visual Average Accuracy', unit: '%' },
    m1Detect: { name: 'Audio-Only M1 Request Detection', unit: '%' },
    m2Keypt: { name: 'Audio-Only M2 Key-Point Coverage', unit: '%' },
    m3Locate: { name: 'Audio-Only M3 Context Localization', unit: '%' },
    m4Trans: { name: 'Audio-Only M4 Transcription', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.21392');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /ODU task/i.test(t.caption));
    if (!tbl) throw new Error('ODU-Bench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      const sz = r[1]?.trim() ?? '';
      if (!name || /^Model$|^Text-only/i.test(name) || /\+ ASR transcript/i.test(name) || isRefRow(name)) continue;
      const aoAvg = firstNum(r[9]);
      if (aoAvg === undefined) continue;
      const avAvg = firstNum(r[2]);
      const key = name + '|' + sz;
      const mapped = MODEL_MAP[key] ?? guardSnapshot(name);
      rows.push({
        model: mapped,
        score: aoAvg,
        metrics: {
          ...(avAvg !== undefined ? { audioVisualAvg: avAvg } : {}),
          ...(firstNum(r[10]) !== undefined ? { m1Detect: firstNum(r[10])! } : {}),
          ...(firstNum(r[11]) !== undefined ? { m2Keypt: firstNum(r[11])! } : {}),
          ...(firstNum(r[12]) !== undefined ? { m3Locate: firstNum(r[12])! } : {}),
          ...(firstNum(r[13]) !== undefined ? { m4Trans: firstNum(r[13])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
