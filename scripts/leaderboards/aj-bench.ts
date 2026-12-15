// AJ-Bench: official leaderboard tables on aj-bench.github.io (Overall Avg@3 across Search, DS, and GUI).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://aj-bench.github.io/#Leaderboard';
const FEED = 'https://aj-bench.github.io/';

const board: Leaderboard = {
  benchmark: 'aj-bench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the AJ-Bench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    search_wide: { name: 'Search Wide', group: 'Search' },
    search_deep: { name: 'Search Deep', group: 'Search' },
    ds_filesystem: { name: 'FileSystem', group: 'Data Systems' },
    ds_postgres: { name: 'Postgres', group: 'Data Systems' },
    gui_ppt: { name: 'PPT', group: 'GUI' },
    gui_word: { name: 'Word', group: 'GUI' },
    gui_excel: { name: 'Excel', group: 'GUI' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const ts = tables(html);
    const main = ts.find((t) => t[0]?.some((c) => /Overall Avg@3/i.test(c.text)));
    if (!main) throw new Error('AJ-Bench: main leaderboard table not found');

    const partKeys = ['search_wide', 'search_deep', 'ds_filesystem', 'ds_postgres', 'gui_ppt', 'gui_word', 'gui_excel'];
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    for (const r of main.slice(2)) {
      if (r.length < 10) continue;
      const raw = cleanModel(r[0].text);
      if (!raw || /^Improvement$/i.test(raw)) continue;
      const agenticCell = r[1].html + ' ' + r[1].text;
      const isAgentic = /10003|✓|✔|true|yes/i.test(agenticCell);
      const score = num(r[9].text);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[partKeys[i]] = v;
      }

      const isLow = /-low$/i.test(raw);
      const model = guardSnapshot(isLow ? raw.replace(/-low$/i, '') : raw);
      const baseSetting = isAgentic ? 'Agentic' : 'Non-agentic';
      const setting = isLow ? `${baseSetting}, low` : baseSetting;
      seen.add(`${model.toLowerCase()}|${setting}|${score}`);
      rows.push({ model, setting, score, trials: 3, metrics });
    }

    // Also capture reasoning-effort ablation rows from Table 2 when distinct from Table 1.
    const ablation = ts.find((t) => t[0]?.some((c) => /^Reasoning$/i.test(c.text)));
    if (ablation) {
      let curModel = '';
      for (const r of ablation.slice(2)) {
        if (r.length < 9) continue;
        const hasModel = r.length >= 10;
        if (hasModel) curModel = cleanModel(r[0].text);
        const offset = hasModel ? 1 : 0;
        const reasoning = r[offset]?.text.trim();
        const score = num(r[offset + 8]?.text);
        if (!curModel || !reasoning || score === undefined) continue;
        // Skip rows already represented in main table (gpt-5-mini low, deepseek-v3.2 N/A)
        if (/^(?:n\/a|-)$/i.test(reasoning)) continue;
        if (curModel.toLowerCase() === 'gpt-5-mini' && reasoning.toLowerCase() === 'low') continue;

        const metrics: Record<string, number> = {};
        for (let i = 0; i < partKeys.length; i++) {
          const v = num(r[offset + 1 + i]?.text);
          if (v !== undefined) metrics[partKeys[i]] = v;
        }
        const model = guardSnapshot(curModel);
        const setting = `Agentic, ${reasoning.toLowerCase()}`;
        rows.push({ model, setting, score, metrics });
      }
    }

    if (!rows.length) throw new Error('AJ-Bench: no rows parsed');
    return rows;
  },
};

export default board;
