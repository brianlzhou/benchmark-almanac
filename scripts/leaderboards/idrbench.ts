import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://project-ai4science.github.io/idrbench-framework';

const ROW_KEYS = ['ipi0', 'ipi5', 'i3s10', 'i3s13', 'i3s20', 'i3s23', 'i2rMrr'] as const;

export default {
  benchmark: 'idrbench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official IDRBench project page (project-ai4science.github.io/idrbench-framework).',
  headline: 'Plain unweighted mean score across all seven IDRBench interdisciplinary research tasks from the official project website, with each task in parts.',
  aliases: {
    'Llama 3.1 70B': 'llama-3-1-70b-instruct',
    'Llama 3.3 70B': 'llama-3-3-70b-instruct',
    'Qwen 3-32B': 'qwen3-32b',
    'GPT o3-mini': 'o3-mini',
    'GPT o4-mini': 'o4-mini',
    'GPT-5-nano': 'gpt-5-nano',
    'Claude Sonnet 4': 'claude-sonnet-4',
  },
  parts: {
    ipi0: 'IPI 0-shot',
    ipi5: 'IPI 5-shot',
    i3s10: 'I3 S1 0-shot',
    i3s13: 'I3 S1 3-shot',
    i3s20: 'I3 S2 0-shot',
    i3s23: 'I3 S2 3-shot',
    i2rMrr: 'I2R MRR',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find((t) => /Non-Reasoning Models/i.test(t[0]?.join(' ') ?? '') && /IPI 0-shot/i.test(t[2]?.[0] ?? ''));
    if (!tbl) throw new Error('idrbench: evaluation table not found');
    const models = tbl[1].map((s) => s.trim()).filter(Boolean);
    const taskRows = tbl.slice(2, 9);
    if (models.length < 10 || taskRows.length !== 7) {
      throw new Error(`idrbench: unexpected shape models=${models.length} rows=${taskRows.length}`);
    }
    const rows: LeaderboardRow[] = [];
    for (let mi = 0; mi < models.length; mi++) {
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let ti = 0; ti < 7; ti++) {
        const v = num(taskRows[ti][mi + 1]);
        if (v !== undefined) {
          vals.push(v);
          metrics[ROW_KEYS[ti]] = v;
        }
      }
      if (vals.length !== 7) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 7) * 1000) / 1000;
      rows.push({ model: guardUndated(models[mi]), score: mean, metrics });
    }
    if (rows.length < 10) throw new Error(`idrbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
