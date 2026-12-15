import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, leadNum } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://pdfbench.github.io';

export default {
  benchmark: 'pdfbench-protein',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation tables published on the official PDFBench project website (pdfbench.github.io).',
  headline: 'Average pLDDT foldability score (higher is better) on PDFBench de novo protein design from the official project website, with ProTrek alignment and EvoLlama scores in stats.',
  stats: {
    repeat: { name: 'Repeat', unit: 'score', better: 'lower', note: 'The table also gives a plus-or-minus spread without specifying a confidence level.' },
    plddtOver70: { name: 'Share with pLDDT > 70', unit: '%', better: 'higher' },
    protrek: { name: 'ProTrek functional alignment score', unit: 'score', better: 'higher' },
    evollama: { name: 'EvoLlama alignment score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = parseHtmlTables(html);
    const tFold = tables.find((t) => /Foldability/i.test(t[0]?.join(' ') ?? ''));
    const tAlign = tables.find((t) => /Model-based Alignment/i.test(t[0]?.join(' ') ?? ''));
    if (!tFold || !tAlign) throw new Error('pdfbench-protein: evaluation tables not found');

    const alignMap = new Map<string, { protrek?: number; evollama?: number }>();
    for (const r of tAlign.slice(2)) {
      const m = (r[0] ?? '').trim();
      if (!m || /^(?:Natural|Random)/i.test(m)) continue;
      alignMap.set(m, { protrek: leadNum(r[1]), evollama: leadNum(r[2]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tFold.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(?:Natural|Random)/i.test(model)) continue;
      const plddt = leadNum(r[7]);
      if (plddt === undefined) continue;
      const metrics: Record<string, number> = {};
      const repeat = r[4]?.match(/^(\d+(?:\.\d+)?)(?:\s*±\s*(\d+(?:\.\d+)?))?$/);
      if (repeat) metrics.repeat = Number(repeat[1]);
      if (repeat?.[2]) metrics.repeatSpread = Number(repeat[2]);
      const gt70 = leadNum(r[8]); if (gt70 !== undefined) metrics.plddtOver70 = gt70;
      const al = alignMap.get(model);
      if (al?.protrek !== undefined) metrics.protrek = al.protrek;
      if (al?.evollama !== undefined) metrics.evollama = al.evollama;
      rows.push({ model, score: plddt, metrics });
    }
    if (rows.length < 5) throw new Error(`pdfbench-protein: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
