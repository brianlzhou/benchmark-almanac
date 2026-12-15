import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2611.39516';

const SETTINGS: Record<string, string | undefined> = {
  'Claude Opus 5.5': 'high effort',
  'GPT-6 Astra': 'high effort',
  'DeepSeek-V4.1-Flash': 'high effort',
  'MiniMax M3.1 Flash': 'NVFP4',
};

function check(ok: unknown, msg = 'GameSWE paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.replace(/\\cellcolor\s*\[HTML\][0-9A-Fa-f]{6}\s*/g, '').trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `GameSWE unexpected percent: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'gameswe',
  static: 'paper',
  url: `${feed}#S4.T2`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Equally weighted mean of the 12 per-game resolution rates across 150 live-runtime mod tasks (Table 2), with task-level 95% bootstrap confidence intervals from Table 9.',
  parts: {
    minecraft: { name: 'Minecraft', unit: '%', group: 'Game' },
    stardewValley: { name: 'Stardew Valley', unit: '%', group: 'Game' },
    garrysMod: { name: "Garry's Mod", unit: '%', group: 'Game' },
    dontStarveTogether: { name: "Don't Starve Together", unit: '%', group: 'Game' },
    terraria: { name: 'Terraria', unit: '%', group: 'Game' },
    rimWorld: { name: 'RimWorld', unit: '%', group: 'Game' },
    mindustry: { name: 'Mindustry', unit: '%', group: 'Game' },
    palworld: { name: 'Palworld', unit: '%', group: 'Game' },
    bindingOfIsaac: { name: 'The Binding of Isaac', unit: '%', group: 'Game' },
    left4Dead2: { name: 'Left 4 Dead 2', unit: '%', group: 'Game' },
    balatro: { name: 'Balatro', unit: '%', group: 'Game' },
    slayTheSpire: { name: 'Slay the Spire', unit: '%', group: 'Game' },
    repair: { name: 'Repair tasks', unit: '%', group: 'Kind', note: 'Pooled over 100 repair tasks.' },
    construction: { name: 'Construction tasks', unit: '%', group: 'Kind', note: 'Pooled over 50 construction tasks.' },
  },
  stats: {
    pooled: { name: 'Pooled resolution rate', unit: '%', better: 'higher', note: 'Share of all 150 tasks resolved.' },
    resolved: { name: 'Resolved tasks', unit: 'count', better: 'higher', note: 'Out of 150 tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('GameSWE') && html.includes('150 tasks'));
    const f2 = /<figure\b[^>]*\bid="S4\.T2"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f9 = /<figure\b[^>]*\bid="A3\.T9"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f2 && f9, 'GameSWE Table 2 or Table 9 missing');

    // First half of Table 2 (6 games) is rendered as an HTML <table>.
    const t2a = grid(flatPaperTables(f2[1])[0]);
    check(t2a.length === 10 && t2a[0].length === 19, `GameSWE Table 2a shape ${t2a.length}x${t2a[0]?.length}`);
    check(t2a[1][1] === 'Minecraft' && t2a[1][16] === 'RimWorld');

    // Second half of Table 2 (6 games + Total) is rendered by LaTeXML as <span class="ltx_tabular">.
    const part2Idx = f2[1].indexOf('id="S4.T2.34"');
    check(part2Idx > 0, 'GameSWE Table 2 second panel missing');
    const p2Html = f2[1].slice(part2Idx);
    const p2Rows = p2Html
      .split(/<span[^>]*class="[^"]*ltx_tr[^"]*"[^>]*>/i)
      .slice(1)
      .map((chunk) =>
        [...chunk.matchAll(/<span[^>]*class="[^"]*ltx_td[^"]*"[^>]*>([\s\S]*?)(?=<span[^>]*class="[^"]*ltx_td|$)/gi)].map((m) =>
          text(m[1]),
        ),
      )
      .filter((cells) => cells.length === 22);
    check(p2Rows.length === 7, `GameSWE Table 2b expected 7 data rows, got ${p2Rows.length}`);

    // Table 9 holds pooled rates, counts, and 95% bootstrap confidence intervals.
    const t9 = grid(flatPaperTables(f9[1])[0]);
    check(t9.length === 9 && t9[0].length === 6, `GameSWE Table 9 shape ${t9.length}x${t9[0]?.length}`);
    check(t9[1][0] === 'Model' && t9[1][2] === 'Game avg.');

    const rows: LeaderboardRow[] = [];
    for (let k = 0; k < 7; k++) {
      const ra = t2a[3 + k];
      const rb = p2Rows[k];
      const r9 = t9[2 + k];
      const model = ra[0].replace(/\u2009/g, '').trim();
      const modelB = rb[0].replace(/\u2009/g, '').trim();
      const model9 = r9[0].trim();
      check(model === modelB && model === model9, `GameSWE model mismatch: ${model} / ${modelB} / ${model9}`);

      const minecraft = pct(ra[1]);
      const stardewValley = pct(ra[4]);
      const garrysMod = pct(ra[7]);
      const dontStarveTogether = pct(ra[10]);
      const terraria = pct(ra[13]);
      const rimWorld = pct(ra[16]);

      const mindustry = pct(rb[1]);
      const palworld = pct(rb[4]);
      const bindingOfIsaac = pct(rb[7]);
      const left4Dead2 = pct(rb[10]);
      const balatro = pct(rb[13]);
      const slayTheSpire = pct(rb[16]);
      const score = pct(rb[19]);
      const repair = pct(rb[20]);
      const construction = pct(rb[21]);

      const score9 = pct(r9[2]);
      check(score === score9, `GameSWE score mismatch Table 2 vs 9 for ${model}: ${score} vs ${score9}`);
      const games = [minecraft, stardewValley, garrysMod, dontStarveTogether, terraria, rimWorld, mindustry, palworld, bindingOfIsaac, left4Dead2, balatro, slayTheSpire];
      const meanGames = games.reduce((a, b) => a + b, 0) / 12;
      check(Math.abs(score - meanGames) <= 0.15, `GameSWE game average mismatch for ${model}: ${score} vs ${meanGames}`);

      const pm = /^(\d+)\/150\s*=\s*(\d+(?:\.\d+)?)/.exec(r9[1].trim());
      check(pm, `GameSWE pooled format mismatch for ${model}: ${r9[1]}`);
      const resolved = Number(pm[1]);
      const pooled = Number(pm[2]);
      const ci = /^\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]$/.exec(r9[3].trim());
      check(ci, `GameSWE CI mismatch for ${model}: ${r9[3]}`);

      rows.push({
        model,
        ...(SETTINGS[model] ? { setting: SETTINGS[model] } : {}),
        score,
        low: Number(ci[1]),
        high: Number(ci[2]),
        metrics: {
          minecraft,
          stardewValley,
          garrysMod,
          dontStarveTogether,
          terraria,
          rimWorld,
          mindustry,
          palworld,
          bindingOfIsaac,
          left4Dead2,
          balatro,
          slayTheSpire,
          repair,
          construction,
          pooled,
          resolved,
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
