import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.22787';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^QwenVL3-(32B|8B)$/i.test(s)) return `${s} (variant unspecified)`;
  return guardSnapshot(s);
}

export default {
  benchmark: 'culturemix',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CultureMix (arXiv:${ARXIV}, Table 6), licensed under CC BY 4.0.`,
  parts: {
    country_avg: { name: 'Country Identification Average', group: 'Task Type', unit: '%', better: 'higher' },
    name_avg: { name: 'Food Name Identification Average', group: 'Task Type', unit: '%', better: 'higher' },
    sf: { name: 'Single Food (SF)', group: 'Mixing Conditions', unit: '%', better: 'higher' },
    mf: { name: 'Multi Food (MF)', group: 'Mixing Conditions', unit: '%', better: 'higher' },
    sfb: { name: 'Single Food + Background (SFB)', group: 'Mixing Conditions', unit: '%', better: 'higher' },
    mfb: { name: 'Multi Food + Background (MFB)', group: 'Mixing Conditions', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean identification accuracy (%) averaged across Country and Food Name identification and all four cultural mixing settings (SF, MF, SFB, MFB, scaled from 0 to 1 into percentages) in Table 6 of the CultureMix paper (arXiv:2511.22787), with task and condition averages in parts. Higher is better. Undated Gemini-2.5-Pro and variant-unspecified QwenVL3 checkpoints are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'InternVL3-78B': 'internvl3-78b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-14B': 'internvl3-14b',
    'InternVL3-8B': 'internvl3-8b',
    'Molmo-72B': 'molmo-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tCountry = tables.find(
      (tbl) =>
        /Table 6\b/i.test(tbl.caption) &&
        tbl.rows[0].some((c) => /SF \(N=988\)/i.test(c)),
    );
    const tName = tables.find(
      (tbl) =>
        /Name Identification/i.test(tbl.caption) &&
        tbl.rows[0].some((c) => /SF \(N=988\)/i.test(c)),
    );
    if (!tCountry || !tName) throw new Error('culturemix: Table 6 subtables not found');

    const parseMap = (tbl: typeof tCountry) => {
      const m = new Map<string, number[]>();
      for (const r of tbl.rows.slice(1)) {
        const raw = cleanLtxCell(r[0] ?? '');
        if (!raw || isRefRow(raw) || /^Avg\.?$/i.test(raw)) continue;
        const vals = r.slice(1, 5).map(firstNum);
        if (vals.some((v) => v === undefined)) continue;
        m.set(raw, (vals as number[]).map((v) => round(v * 100, 1)));
      }
      return m;
    };

    const cMap = parseMap(tCountry);
    const nMap = parseMap(tName);
    const rows: LeaderboardRow[] = [];
    for (const [raw, c] of cMap.entries()) {
      const n = nMap.get(raw);
      if (!n) continue;
      const countryAvg = round((c[0] + c[1] + c[2] + c[3]) / 4, 2);
      const nameAvg = round((n[0] + n[1] + n[2] + n[3]) / 4, 2);
      rows.push({
        model: mapModel(raw),
        score: round((countryAvg + nameAvg) / 2, 2),
        metrics: {
          country_avg: countryAvg,
          name_avg: nameAvg,
          sf: round((c[0] + n[0]) / 2, 2),
          mf: round((c[1] + n[1]) / 2, 2),
          sfb: round((c[2] + n[2]) / 2, 2),
          mfb: round((c[3] + n[3]) / 2, 2),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`culturemix: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
