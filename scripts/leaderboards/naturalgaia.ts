import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/KeLes-Coding/NatureGAIA';
const FEED = 'https://raw.githubusercontent.com/KeLes-Coding/NatureGAIA/main/README.md';

export default {
  benchmark: 'naturalgaia',
  static: 'paper',
  harnesses: 'system',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the NatureGAIA repository README (arXiv:2508.01330).',
  headline: 'NaturalGAIA overall GUI agent task success rate (SR, %) across difficulty levels 1 to 3 from the repository README.',
  stats: {
    level1Sr: { name: 'Level-1 success rate', unit: '%', better: 'higher' },
    level2Sr: { name: 'Level-2 success rate', unit: '%', better: 'higher' },
    level3Sr: { name: 'Level-3 success rate', unit: '%', better: 'higher' },
    matCr: { name: 'Overall MAT/CR', unit: '%' },
    wpsr: { name: 'Weighted progress success rate (WPSR)', unit: '%', better: 'higher' },
    atsr: { name: 'Action trajectory success rate (ATSR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /overall sr/i.test((g[0] ?? []).join(' ')) && /level-1 sr/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('naturalgaia: Overall SR table not found');
    const srIdx = t[0].findIndex((h) => /^overall sr$/i.test(cleanCell(h)));
    const wpsrIdx = t[0].findIndex((h) => /overall wpsr/i.test(cleanCell(h)));
    const atsrIdx = t[0].findIndex((h) => /overall atsr/i.test(cleanCell(h)));
    if (srIdx < 0) throw new Error('naturalgaia: Overall SR column not found');
    const additional = { level1Sr: 'Level-1 SR', level2Sr: 'Level-2 SR', level3Sr: 'Level-3 SR', matCr: 'Overall MAT/CR' };
    const columns = t[0].map(cleanCell);

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const sr = firstNum(r[srIdx]);
      if (sr === undefined) continue;
      let harness: string | undefined;
      let model = raw;
      if (/LightManusGemini-2.*Jarvis.*\.5-pro/i.test(raw)) {
        harness = 'LightManus_Jarvis';
        model = 'Gemini-2.5-Pro';
      } else {
        const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        if (m) {
          harness = m[1].trim();
          model = m[2].trim();
        }
      }
      const metrics: Record<string, number> = {};
      for (const [key, label] of Object.entries(additional)) {
        const cell = cleanCell(r[columns.indexOf(label)] ?? '');
        if (!/^\d+(?:\.\d+)?%$/.test(cell)) throw new Error('naturalgaia: invalid ' + label);
        metrics[key] = Number(cell.slice(0, -1));
      }
      const wpsr = wpsrIdx >= 0 ? firstNum(r[wpsrIdx]) : undefined;
      const atsr = atsrIdx >= 0 ? firstNum(r[atsrIdx]) : undefined;
      if (wpsr !== undefined) metrics.wpsr = round(wpsr, 1);
      if (atsr !== undefined) metrics.atsr = round(atsr, 1);
      rows.push({
        model: guardSnapshot(model),
        score: round(sr, 1),
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`naturalgaia: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
