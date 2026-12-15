// MotionGraphicsBench (Figma and Stanford University): programmatic verification of 100 SVG motion-graphics tasks.
// Reads Appendix Table 14 (Pass@1 [95% CI] across 47 model/effort configurations) and Table 15 (Pass@32 [95% CI])
// from the official arXiv HTML paper (arXiv:2611.10592).
// Source verbatim CI column header: "Pass@1 [95% CI]" (paired 95% confidence intervals wired to row.low / row.high).
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE = 'https://arxiv.org/abs/2611.10592';
const FEED = 'https://arxiv.org/html/2611.10592';

const cleanText = (s: string) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function splitConfig(raw: string): { model: string; setting?: string } {
  const m = raw.match(/^(.+?)\s+\(([^()]+)\)$/);
  if (!m) return { model: raw.trim() };
  return { model: m[1].trim(), setting: m[2].trim() };
}

function parseScoreCi(cell: string): { score: number; low?: number; high?: number } | null {
  const m = cell.match(/^(\d+(?:\.\d+)?)\s*\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]$/);
  if (m) return { score: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
  const n = Number(cell);
  return Number.isFinite(n) ? { score: n } : null;
}

function parseTwoColTable(tableHtml: string): Array<{ config: string; score: number; low?: number; high?: number }> {
  const out: Array<{ config: string; score: number; low?: number; high?: number }> = [];
  for (const tr of tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanText(c[1]));
    if (cells.length < 2) continue;
    for (let offset = 0; offset + 1 < cells.length; offset += 2) {
      const cfg = cells[offset];
      const val = cells[offset + 1];
      if (!cfg || /^configuration$/i.test(cfg)) continue;
      const parsed = parseScoreCi(val);
      if (parsed) out.push({ config: cfg, ...parsed });
    }
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'motiongraphicsbench',
  url: PAGE,
  feed: FEED,
  terms: 'Public arXiv HTML paper (arXiv:2611.10592) published by Figma and Stanford University.',
  static: 'paper',
  stats: {
    tokenCap: { name: 'Token cap', unit: 'tokens', note: 'Table 12 specifies each cap by model and effort. See the separate 1,024-token units for limits that require six significant digits.' },
    tokenCapKi: { name: 'Token cap (units of 1,024 tokens)', unit: 'count', note: '128 means exactly 131,072 tokens. This avoids rounding to 131,070 in the five-significant-digit store.' },
    generations: { name: 'Intended generations per instance', unit: 'count', note: 'The first attempt supplies pass@1. Only the 32-generation configurations also report pass@32.' },
    passAt32: {
      name: 'pass@32',
      unit: '%',
      better: 'higher',
      note: 'Probability of at least one verified animation across 32 sampled attempts.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);

    const pass1Table = tables.find((t) => /Configuration[\s\S]{0,200}Pass@1\s*\[95%\s*CI\]/i.test(cleanText(t)));
    const pass32Table = tables.find((t) => /Configuration[\s\S]{0,200}Pass@32\s*\[95%\s*CI\]/i.test(cleanText(t)));
    if (!pass1Table) throw new Error('MotionGraphicsBench: Pass@1 [95% CI] table not found');

    // Appendix D inventories all 47 configurations. Use its exact version labels
    // and the corresponding shorter Table 14 labels only within this paper.
    const inventory = paperTables(html).map(grid).find((t) =>
      t[0]?.join('|') === 'Model / version|Provider|Effort|n|Token cap');
    if (!inventory) throw new Error('MotionGraphicsBench: missing Table 12');
    const short: Record<string, string> = {
      'Gemini 3 Flash Preview': 'Gemini 3 Flash',
      'Gemini 3.1 Pro Preview': 'Gemini 3.1 Pro',
      'DeepSeek V4 Flash 0731': 'DeepSeek V4 Flash',
      'DeepSeek V4 Pro 0813': 'DeepSeek V4 Pro',
      'Inkling NVFP4': 'Inkling',
      'Nemotron 3 Ultra NVFP4': 'Nemotron 3 Ultra',
    };
    const configs = new Map<string, { tokenCap: number; generations: number; open: boolean }>();
    for (const [version, , markedEffort, count, cap] of inventory.slice(1)) {
      const bare = version.replace(/ †$/, '');
      const effort = markedEffort.replace(/ (?:∗(?:,[CT])?|[CT])$/, '');
      const key = (short[bare] ?? bare) + ' (' + effort + ')';
      if (configs.has(key) || !/^(?:1|32)$/.test(count) || !/^\d{2,3},\d{3}$/.test(cap))
        throw new Error('MotionGraphicsBench: invalid Table 12 configuration ' + key);
      configs.set(key, { tokenCap: Number(cap.replace(',', '')), generations: Number(count), open: version.endsWith(' †') });
    }

    const p32Map = new Map<string, ReturnType<typeof parseTwoColTable>[number]>();
    if (pass32Table) {
      for (const e of parseTwoColTable(pass32Table)) {
        if (p32Map.has(e.config)) throw new Error('MotionGraphicsBench: duplicate Table 15 entry');
        p32Map.set(e.config, e);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const e of parseTwoColTable(pass1Table)) {
      const { model, setting } = splitConfig(e.config);
      const row: LeaderboardRow = {
        model,
        score: e.score,
      };
      if (setting && setting !== 'default') row.setting = setting;
      if (typeof e.low === 'number' && typeof e.high === 'number') {
        row.low = e.low;
        row.high = e.high;
      }
      const p32 = p32Map.get(e.config);
      const config = configs.get(e.config);
      if (!config || (config.generations === 32) !== Boolean(p32))
        throw new Error('MotionGraphicsBench: check configuration ' + e.config);
      configs.delete(e.config);
      row.open = config.open;
      row.metrics = { generations: config.generations };
      // Retain source precision through sync without storing a rounded token limit.
      if (Number(config.tokenCap.toPrecision(5)) === config.tokenCap) row.metrics.tokenCap = config.tokenCap;
      else if (config.tokenCap === 131072) row.metrics.tokenCapKi = config.tokenCap / 1024;
      else throw new Error('MotionGraphicsBench: token cap cannot round-trip for ' + e.config);
      if (p32) {
        if (p32.low === undefined || p32.high === undefined || p32.low > p32.score || p32.high < p32.score)
          throw new Error('MotionGraphicsBench: check pass@32 interval ' + e.config);
        row.metrics.passAt32 = p32.score;
        row.metrics.passAt32Low = p32.low;
        row.metrics.passAt32High = p32.high;
        p32Map.delete(e.config);
      }
      rows.push(row);
    }
    if (configs.size || p32Map.size) throw new Error('MotionGraphicsBench: unmatched configurations');
    if (rows.length === 0) throw new Error('MotionGraphicsBench: parsed zero rows');
    return rows;
  },
};

export default board;
