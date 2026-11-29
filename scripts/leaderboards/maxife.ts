// MaXIFE (OPPO Mente Lab, arXiv 2506.01776), read from the official arXiv HTML paper (Tables 1, 7 and 11).
// Uses exact dated model snapshots from Table 7. Headline score is Loose compliance accuracy (%) averaged across all 23 languages;
// keeps High/Medium/Low resource tier averages for both Loose (Table 1) and Strict (Table 11) scoring.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables } from '../lib/boards/arxiv-throttled.ts';

const PAPER = 'https://arxiv.org/abs/2506.01776';
const FEED = 'https://arxiv.org/html/2506.01776';

const r2 = (n: number) => Math.round(n * 100) / 100;

function firstPercent(raw: string | undefined): number | null {
  const m = raw?.match(/([\d.]+)%/);
  return m ? Number(m[1]) : null;
}

const board: Leaderboard = {
  benchmark: 'maxife',
  url: PAPER,
  feed: FEED,
  static: 'paper',
  headline: 'Mean loose compliance accuracy across all 23 languages.',
  terms: 'Published paper results from MaXIFE (OPPO Mente Lab, arXiv 2506.01776). The almanac credits and links the paper.',
  aliases: {
    'GPT-4o (2024-05-13)': 'gpt-4o-may-2024',
    'Claude-3.5 Sonnet (2024-06-21)': 'claude-3-5-sonnet',
    'Gemini-1.5 Pro (2024-05-23)': 'gemini-1-5-pro-may-2024',
    'Gemini-1.5 Flash (2024-05-23)': 'gemini-1-5-flash-may-2024',
    'GPT-3.5 Turbo (2024-01-25)': 'gpt-3-5-turbo-jan-2024',
  },
  parts: {
    looseHighRes: { name: 'High-resource (Loose)', group: 'Loose accuracy' },
    looseMediumRes: { name: 'Medium-resource (Loose)', group: 'Loose accuracy' },
    looseLowRes: { name: 'Low-resource (Loose)', group: 'Loose accuracy' },
    strictOverall: { name: 'Overall (Strict)', group: 'Strict accuracy' },
    strictHighRes: { name: 'High-resource (Strict)', group: 'Strict accuracy' },
    strictMediumRes: { name: 'Medium-resource (Strict)', group: 'Strict accuracy' },
    strictLowRes: { name: 'Low-resource (Strict)', group: 'Strict accuracy' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const allTables = await paperTables(FEED);

    const verTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h[0] === 'model' && h[1] === 'company' && h[2] === 'version';
    });
    const versionByModel = new Map<string, string>();
    if (verTbl) {
      for (const r of verTbl.slice(1)) {
        const m = r[0]?.text.trim() ?? '';
        const v = r[2]?.text.trim() ?? '';
        if (m && v) versionByModel.set(m.toLowerCase(), `${m} (${v})`);
      }
    }

    const langTables = allTables.filter((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h[0] === 'resource' && h[1] === 'language' && h.some((x) => x.includes('gpt-4o'));
    });
    if (langTables.length < 2) throw new Error('MaXIFE Table 1 and Table 11 missing');
    const looseTbl = langTables[0];
    const strictTbl = langTables[1];

    const modelHeaders = looseTbl[0].slice(2, -1).map((c) => c.text.trim());
    if (modelHeaders.length < 5) throw new Error('MaXIFE model columns changed');

    function summarize(tbl: typeof looseTbl) {
      const langVals: number[][] = modelHeaders.map(() => []);
      const tiers: Record<string, number[]> = {};
      for (const row of tbl.slice(1)) {
        const offset = row.length === modelHeaders.length + 3 ? 2 : 1;
        const label = row[offset - 1]?.text.trim() ?? '';
        const nums = modelHeaders.map((_, i) => firstPercent(row[offset + i]?.text));
        if (nums.some((v) => v == null)) continue;
        const vals = nums as number[];
        if (/^average\s+(high|medium|low)$/i.test(label)) {
          tiers[label.toLowerCase().replace(/\s+/g, '')] = vals;
        } else {
          vals.forEach((v, i) => langVals[i].push(v));
        }
      }
      return { langVals, tiers };
    }

    const loose = summarize(looseTbl);
    const strict = summarize(strictTbl);

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < modelHeaders.length; i++) {
      const rawName = modelHeaders[i];
      const lVals = loose.langVals[i];
      const sVals = strict.langVals[i];
      if (lVals.length < 20) continue;
      const score = r2(lVals.reduce((a, b) => a + b, 0) / lVals.length);
      const metrics: Record<string, number> = {};
      if (loose.tiers.averagehigh?.[i] != null) metrics.looseHighRes = loose.tiers.averagehigh[i];
      if (loose.tiers.averagemedium?.[i] != null) metrics.looseMediumRes = loose.tiers.averagemedium[i];
      if (loose.tiers.averagelow?.[i] != null) metrics.looseLowRes = loose.tiers.averagelow[i];
      if (sVals.length >= 20) metrics.strictOverall = r2(sVals.reduce((a, b) => a + b, 0) / sVals.length);
      if (strict.tiers.averagehigh?.[i] != null) metrics.strictHighRes = strict.tiers.averagehigh[i];
      if (strict.tiers.averagemedium?.[i] != null) metrics.strictMediumRes = strict.tiers.averagemedium[i];
      if (strict.tiers.averagelow?.[i] != null) metrics.strictLowRes = strict.tiers.averagelow[i];
      rows.push({
        model: versionByModel.get(rawName.toLowerCase()) ?? rawName,
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('MaXIFE parsed 0 rows');
    return rows;
  },
};

export default board;
