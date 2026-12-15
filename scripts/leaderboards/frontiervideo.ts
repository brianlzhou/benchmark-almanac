// FrontierVideo: official leaderboard table on frontiervideo.github.io/#leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://frontiervideo.github.io/#leaderboard';
const FEED = 'https://frontiervideo.github.io/';

const board: Leaderboard = {
  benchmark: 'frontiervideo',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  terms: 'Public leaderboard published by the FrontierVideo authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    visual: { name: 'Visual recreation', group: 'Form' },
    footage: { name: 'Footage editing', group: 'Form' },
    motion: { name: 'Motion fusion', group: 'Form' },
    camera: { name: '3D camerawork', group: 'Form' },
    script: { name: 'Script realization', group: 'Form' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const ts = tables(html);
    const t = ts.find((tbl) => tbl[0]?.some((c) => /^Visual$/i.test(c.text)) && tbl[0]?.some((c) => /^Footage$/i.test(c.text)));
    if (!t) throw new Error('FrontierVideo: overall leaderboard table not found');

    // The Script Realization table is transposed. Its model order differs from
    // the main board. A label must name one column and one leaderboard entry.
    const tasks = ts.find((tbl) => tbl[0]?.[0]?.text === 'Task' && tbl[0]?.some((c) => c.text === 'Step 5 Preview'));
    if (!tasks) throw new Error('FrontierVideo: Script Realization tasks missing');
    const columns = tasks[0].map((c) => c.text);
    if (new Set(columns).size !== columns.length) throw new Error('FrontierVideo: ambiguous task column');
    const seen = new Set<string>();
    const taskKeys = new Set<string>();
    const slices = tasks.slice(1).map((cells) => {
      const name = cells[0].text;
      const key = 'script_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      if (!name || taskKeys.has(key) || cells.length !== columns.length) throw new Error('FrontierVideo: invalid task ' + name);
      taskKeys.add(key);
      return { key, name, cells };
    });
    board.parts = {
      ...board.parts,
      ...Object.fromEntries(slices.map(({ key, name }) => [key, { name, unit: 'score', group: 'Script Realization tasks' }])),
    };
    const keys = ['visual', 'footage', 'motion', 'camera', 'script'] as const;
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7) continue;
      const cellHtml = r[0].html;
      const nameMatch = cellHtml.match(/<span[^>]*class="plot-model-name"[^>]*>([\s\S]*?)<\/span>\s*<span[^>]*class="plot-harness"/i);
      const rawName = text((nameMatch?.[1] ?? r[0].text).replace(/<span[^>]*class="sr-only"[^>]*>[\s\S]*?<\/span>/gi, ''));
      const harnessMatch = cellHtml.match(/<span[^>]*class="plot-harness"[^>]*>[\s\S]*?<span>([\s\S]*?)<\/span>/i);
      const harness = harnessMatch ? text(harnessMatch[1]) : undefined;
      const overall = num(r[1].text);
      if (!rawName || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const column = columns.indexOf(rawName);
      if (column > 0) {
        if (seen.has(rawName)) throw new Error('FrontierVideo: ambiguous harness for ' + rawName);
        seen.add(rawName);
        for (const { key, cells } of slices) {
          const value = cells[column].text;
          if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100)
            throw new Error('FrontierVideo: invalid script task score for ' + rawName + ' / ' + key);
          metrics[key] = Number(value);
        }
      }
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[keys[i]] = v;
      }
      rows.push({
        model: guardSnapshot(rawName),
        ...(harness ? { harness } : {}),
        score: overall,
        metrics,
      });
    }
    if (seen.size !== columns.length - 1) throw new Error('FrontierVideo: unmatched task header');
    if (!rows.length) throw new Error('FrontierVideo: no valid rows');
    return rows;
  },
};

export default board;
