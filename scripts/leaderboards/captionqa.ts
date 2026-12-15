// CaptionQA: utility-based image captioning benchmark across 33,027 multiple-choice questions in 4 domains.
// Reads the live HTML leaderboard table at captionqa.github.io/website/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated, stripHtml } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://captionqa.github.io/website/';

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDay(raw: string): string | undefined {
  const m = raw.match(/(\d{4})-([A-Za-z]{3})-(\d{1,2})/);
  if (!m) return undefined;
  const mm = MONTHS[m[2].toLowerCase()];
  return mm ? `${m[1]}-${mm}-${m[3].padStart(2, '0')}` : undefined;
}

const board: Leaderboard = {
  benchmark: 'captionqa',
  url: URL,
  feed: URL,
  terms: 'Public GitHub Pages leaderboard published by the CaptionQA authors.',
  aliases: {
    'Mistral Small 3.1-24B': 'mistral-small-3-1',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
  },
  parts: {
    natural: { name: 'Natural', group: 'Domain' },
    document: { name: 'Document', group: 'Domain' },
    ecomm: { name: 'E-commerce', group: 'Domain' },
    embodied: { name: 'Embodied', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const target = tables.find((t) => /Overall/i.test(t) && /Embodied/i.test(t));
    if (!target) throw new Error('CaptionQA overall leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const tr of target.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => stripHtml(c[1]));
      if (cells.length < 9 || /^rank$/i.test(cells[0])) continue;
      // Columns: Rank, Model (contains date + model + org), Type, Size, Overall, Natural, Document, E-comm, Embodied
      const date = parseDay(cells[0]) ?? parseDay(cells[1]);
      // Extract clean model name from cell 1 (strip leading YYYY-Mon-DD and trailing org label if separate elements)
      const tdMatch = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)];
      if (tdMatch.length < 9) continue;
      const modelTd = tdMatch[1][1];
      const beforeBr = modelTd.split(/<br\s*\/?>|<span\b/i)[0] ?? modelTd;
      let rawModel = stripHtml(beforeBr);
      const sizeCell = cells[3].trim();
      if (sizeCell && sizeCell !== '-' && !rawModel.toLowerCase().includes(sizeCell.toLowerCase())) {
        rawModel = `${rawModel}-${sizeCell}`;
      }
      const overall = Number(cells[4]);
      const natural = Number(cells[5]);
      const doc = Number(cells[6]);
      const ecomm = Number(cells[7]);
      const embodied = Number(cells[8]);
      if (!rawModel || !Number.isFinite(overall)) continue;
      const open = /open-source|open/i.test(cells[2]) ? true : /proprietary/i.test(cells[2]) ? false : undefined;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(natural)) metrics.natural = natural;
      if (Number.isFinite(doc)) metrics.document = doc;
      if (Number.isFinite(ecomm)) metrics.ecomm = ecomm;
      if (Number.isFinite(embodied)) metrics.embodied = embodied;
      rows.push({
        model: guardUndated(rawModel),
        score: overall,
        ...(date ? { date } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`CaptionQA table returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
