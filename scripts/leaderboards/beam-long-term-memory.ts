// BEAM Long-Term Memory Benchmark (Tavakoli et al.), read from the official project page.
// Parses the four context-length tables (128K, 500K, 1M and 10M tokens) across Vanilla, RAG and LIGHT settings.
// Headline score is the mean across all four context lengths (0 to 1); individual context lengths are kept as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://mohammadtavakoli78.github.io/beam-light/';

const r3 = (n: number) => Math.round(n * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'beam-long-term-memory',
  url: URL,
  feed: URL,
  headline: 'Mean score across the 128K, 500K, 1M and 10M token conversation lengths.',
  terms: 'Public BEAM project page results. The almanac credits and links mohammadtavakoli78.github.io/beam-light/.',
  aliases: {
    'Llama 4 Maverick': 'llama-4-maverick',
    'GPT-4.1-nano': 'gpt-4-1-nano',
  },
  parts: {
    ctx128k: { name: '128K tokens' },
    ctx500k: { name: '500K tokens' },
    ctx1m: { name: '1M tokens' },
    ctx10m: { name: '10M tokens' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const scoreTables = allTables.filter((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h[0] === 'model' && h.includes('vanilla') && h.includes('rag') && h.includes('light');
    });
    if (scoreTables.length !== 4) throw new Error(`BEAM expected 4 context-length tables, got ${scoreTables.length}`);

    const lengthKeys = ['ctx128k', 'ctx500k', 'ctx1m', 'ctx10m'] as const;
    const settings = ['Vanilla', 'RAG', 'LIGHT'] as const;
    const acc = new Map<string, { model: string; setting: string; metrics: Record<string, number> }>();

    for (let ti = 0; ti < 4; ti++) {
      const tbl = scoreTables[ti];
      const lenKey = lengthKeys[ti];
      for (const cells of tbl.slice(1)) {
        if (cells.length < 4) continue;
        const model = cells[0]?.text.trim() ?? '';
        if (!model) continue;
        for (let si = 0; si < settings.length; si++) {
          const v = num(cells[1 + si]?.text);
          if (v == null) continue;
          const setting = settings[si];
          const id = `${model}|${setting}`;
          if (!acc.has(id)) acc.set(id, { model, setting, metrics: {} });
          acc.get(id)!.metrics[lenKey] = v;
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const entry of acc.values()) {
      const vals = lengthKeys.map((k) => entry.metrics[k]).filter((v): v is number => v != null);
      if (!vals.length) continue;
      const score = r3(vals.reduce((a, b) => a + b, 0) / vals.length);
      rows.push({
        model: entry.model,
        setting: entry.setting,
        score,
        metrics: entry.metrics,
      });
    }
    if (!rows.length) throw new Error('BEAM parsed 0 rows');
    return rows;
  },
};

export default board;
