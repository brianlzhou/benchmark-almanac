// MMedBench: multilingual medical multiple-choice QA benchmark with rationales across six languages.
// Reads the live HTML leaderboard table at henrychur.github.io/MultilingualMedQA/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated, stripHtml } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://henrychur.github.io/MultilingualMedQA/';

const board: Leaderboard = {
  benchmark: 'mmedbench',
  url: URL,
  feed: URL,
  terms: 'Public GitHub Pages leaderboard published by the MMedBench authors.',
  aliases: {
    'Llama 3-8B': 'llama-3-8b',
    'Mistral-7B': 'mistral-7b-v0-1',
    'Gemini-1.0 pro': 'gemini-1-0-pro',
  },
  stats: {
    rationaleBleu1: { name: 'Rationale BLEU-1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = html.match(/<table[\s\S]*?<\/table>/i)?.[0];
    if (!tbl) throw new Error('MMedBench leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const tr of tbl.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const tds = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1]);
      if (tds.length < 6) continue;
      // td[0]=rank, td[1]=model<br><a...>, td[2]=code, td[3]=size, td[4]=accuracy %, td[5]=rationale BLEU-1
      const beforeBr = tds[1].split(/<br\s*\/?>|<a\b/i)[0] ?? tds[1];
      let rawName = stripHtml(beforeBr);
      const sizeCell = stripHtml(tds[3]);
      if (sizeCell && !/^NA$/i.test(sizeCell) && !rawName.toLowerCase().includes(sizeCell.toLowerCase())) {
        rawName = `${rawName}-${sizeCell}`;
      }
      const score = Number(stripHtml(tds[4]));
      if (!rawName || !Number.isFinite(score)) continue;
      const bleu = Number(stripHtml(tds[5]));
      const paramsMatch = sizeCell.match(/^([\d.]+)\s*B$/i);
      const params = paramsMatch ? Number(paramsMatch[1]) : undefined;
      rows.push({
        model: guardUndated(rawName),
        score,
        ...(params !== undefined && Number.isFinite(params) ? { params } : {}),
        ...(Number.isFinite(bleu) ? { metrics: { rationaleBleu1: bleu } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`MMedBench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
