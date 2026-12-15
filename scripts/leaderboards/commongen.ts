// CommonGen tests generative commonsense reasoning by asking models to write a plausible English
// sentence covering a given set of concepts. This importer reads the official archived CommonGen
// v1.1 test leaderboard hosted by USC INK Lab, which ranks 21 submissions by SPICE and also
// reports BLEU-4 and CIDEr (skipping the human Upper Bound row).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://inklab.usc.edu/CommonGen/leaderboard.html';

const months: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function isoDate(raw: string): string | undefined {
  const m = raw.trim().match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (!m) return undefined;
  const mon = months[m[1].toLowerCase()];
  if (!mon) return undefined;
  return `${m[3]}-${mon}-${m[2].padStart(2, '0')}`;
}

const board: Leaderboard = {
  benchmark: 'commongen',
  url: feed,
  feed,
  terms: 'Public official CommonGen leaderboard published by USC INK Lab at https://inklab.usc.edu/CommonGen/leaderboard.html.',
  headline: 'The official CommonGen v1.1 leaderboard ranks models by SPICE on the test set and reports BLEU-4 and CIDEr alongside it.',
  stats: {
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const start = html.indexOf('CommonGen Leaderboard (v1.1)');
    if (start < 0) throw new Error('CommonGen v1.1 leaderboard section missing');
    const tblMatch = html.slice(start).match(/<table[^>]*>([\s\S]*?)<\/table>/i);
    if (!tblMatch) throw new Error('CommonGen v1.1 table missing');
    const rows: LeaderboardRow[] = [];
    // Split on </tr> so row 3 (KFCNet), which omits its opening <tr> tag in the source HTML, is still captured
    for (const chunk of tblMatch[1].split(/<\/tr>/i)) {
      const tds = [...chunk.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 5) continue;
      const modelHtml = tds[1].match(/<p[^>]*class="model"[^>]*>([\s\S]*?)<\/p>/i)?.[1];
      const model = text(modelHtml ?? '').replace(/[\u200b]/g, '').trim();
      if (!model || /^Upper Bound$/i.test(model)) continue;
      const instHtml = tds[1].match(/<p[^>]*class="institution"[^>]*>([\s\S]*?)<\/p>/i)?.[1];
      const submitter = instHtml ? text(instHtml).replace(/[\u200b.]+$/g, '').trim() : undefined;
      const dateRaw = tds[0].match(/class="date[^"]*"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? '';
      const date = isoDate(text(dateRaw));
      const link = [...tds[1].matchAll(/href="(https?:\/\/[^"]+)"/gi)].map((m) => m[1])[0];
      const bleu4 = Number(text(tds[2]));
      const cider = Number(text(tds[3]));
      const spice = Number(text(tds[4]));
      if (![bleu4, cider, spice].every(Number.isFinite)) continue;
      rows.push({
        model,
        score: spice,
        ...(date ? { date } : {}),
        ...(submitter ? { submitter } : {}),
        ...(link ? { link } : {}),
        metrics: { bleu4, cider },
      });
    }
    return checked(rows, 21);
  },
};

export default board;
