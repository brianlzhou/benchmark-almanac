import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2609.20819';

function check(ok: unknown, msg = 'PersistBench-4D paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function parseCell(cell: string): [number, number | null] {
  const m = /^(\d+(?:\.\d+)?)%\s*\(\s*(?:(\d+(?:\.\d+)?)%|N\/A)\s*\)$/.exec(cell.trim());
  check(m, `PersistBench-4D unexpected cell: ${cell}`);
  return [Number(m[1]), m[2] !== undefined ? Number(m[2]) : null];
}

const board: Leaderboard = {
  benchmark: 'persistbench-4d',
  static: 'paper',
  url: `${feed}#S5.T1`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Plain mean of the six invisible-segment visual memory percentages in Table 1 (object permanence, motion continuity, and appearance preservation across static and dynamic objects), as the paper reports no single overall column.',
  parts: {
    staticPermanence: { name: 'Static permanence', unit: '%', group: 'Static objects' },
    staticContinuity: { name: 'Static continuity', unit: '%', group: 'Static objects' },
    staticAppearance: { name: 'Static appearance', unit: '%', group: 'Static objects' },
    dynamicPermanence: { name: 'Dynamic permanence', unit: '%', group: 'Dynamic objects' },
    dynamicContinuity: { name: 'Dynamic continuity', unit: '%', group: 'Dynamic objects' },
    dynamicAppearance: { name: 'Dynamic appearance', unit: '%', group: 'Dynamic objects' },
  },
  stats: {
    visStaticPermanence: { name: 'Visible static permanence', unit: '%', better: 'higher' },
    visStaticContinuity: { name: 'Visible static continuity', unit: '%', better: 'higher' },
    visStaticAppearance: { name: 'Visible static appearance', unit: '%', better: 'higher' },
    visDynamicPermanence: { name: 'Visible dynamic permanence', unit: '%', better: 'higher' },
    visDynamicContinuity: { name: 'Visible dynamic continuity', unit: '%', better: 'higher' },
    visDynamicAppearance: { name: 'Visible dynamic appearance', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rawHtml = await paperHtml(feed);
    check(rawHtml.includes('PersistBench') && rawHtml.includes('Can 4D Foundation Models Remember'));
    // Strip LaTeXML \phantom{0} alignment spans so "0 3.14%" reads as "3.14%".
    const html = rawHtml.replace(/<span[^>]*style="[^"]*visibility\s*:\s*hidden[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '');
    const fig = /<figure\b[^>]*\bid="S5\.T1"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'PersistBench-4D Table 1 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 14 && g[0].length === 9, `PersistBench-4D Table 1 shape ${g.length}x${g[0]?.length}`);
    check(g[1].join('|') === '|Models|Memory|Permanence|Continuity|Appearance|Permanence|Continuity|Appearance');

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < g.length; i++) {
      const r = g[i];
      const model = r[1].replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').trim();
      check(model && (r[2].trim() === 'Implicit' || r[2].trim() === 'Explicit'));
      const [sp, vsp] = parseCell(r[3]);
      const [sc, vsc] = parseCell(r[4]);
      const [sa, vsa] = parseCell(r[5]);
      const [dp, vdp] = parseCell(r[6]);
      const [dc, vdc] = parseCell(r[7]);
      const [da, vda] = parseCell(r[8]);
      const score = Number(((sp + sc + sa + dp + dc + da) / 6).toFixed(2));
      const metrics: Record<string, number> = {
        staticPermanence: sp,
        staticContinuity: sc,
        staticAppearance: sa,
        dynamicPermanence: dp,
        dynamicContinuity: dc,
        dynamicAppearance: da,
      };
      if (vsp !== null) metrics.visStaticPermanence = vsp;
      if (vsc !== null) metrics.visStaticContinuity = vsc;
      if (vsa !== null) metrics.visStaticAppearance = vsa;
      if (vdp !== null) metrics.visDynamicPermanence = vdp;
      if (vdc !== null) metrics.visDynamicContinuity = vdc;
      if (vda !== null) metrics.visDynamicAppearance = vda;
      rows.push({ model, open: true, score, metrics });
    }
    return checked(rows, 12);
  },
};

export default board;
