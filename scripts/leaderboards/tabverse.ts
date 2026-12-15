// TABVERSE (MBZUAI & SUTD): aligned HTML, Markdown, LaTeX, and image table QA benchmark.
// Reads the inline QA array in mbzuai-nlp.github.io/TABVERSE/leaderboard.html ranked by VLM-Image QA Avg.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://mbzuai-nlp.github.io/TABVERSE/leaderboard.html';

interface QaEntry {
  model: string;
  params?: string;
  type?: string;
  img: [number, number, number] | null;
  txt: [number, number, number] | null;
}

const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;

const board: Leaderboard = {
  benchmark: 'tabverse',
  url: PAGE,
  feed: PAGE,
  headline: 'Mean exact-match accuracy across HTML, LaTeX, and Markdown table images in the Question Answering VLM-Image pipeline, matching the leaderboard default sort.',
  terms: 'Published publicly by MBZUAI and SUTD under GPL-3.0 in mbzuai-nlp/TABVERSE.',
  parts: {
    imgHtml: { name: 'Image (HTML source)', group: 'Image Pipeline', unit: '%' },
    imgLatex: { name: 'Image (LaTeX source)', group: 'Image Pipeline', unit: '%' },
    imgMd: { name: 'Image (Markdown source)', group: 'Image Pipeline', unit: '%' },
    txtAvg: { name: 'Text Pipeline Average', group: 'Text Pipeline', unit: '%' },
    txtHtml: { name: 'Text (HTML)', group: 'Text Pipeline', unit: '%' },
    txtLatex: { name: 'Text (LaTeX)', group: 'Text Pipeline', unit: '%' },
    txtMd: { name: 'Text (Markdown)', group: 'Text Pipeline', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const marker = 'const QA = ';
    const idx = html.indexOf(marker);
    if (idx < 0) throw new Error('TABVERSE QA array missing');
    const items = jsLiteral<QaEntry[]>(html, idx + marker.length);
    if (!Array.isArray(items)) throw new Error('TABVERSE QA payload is not an array');

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      // Only include multimodal models scored on the default VLM-Image QA pipeline
      if (!item.model || !Array.isArray(item.img) || item.img.length < 3) continue;
      const cleanName = item.model.replace(/\*+$/, '').trim();
      const metrics: Record<string, number> = {
        imgHtml: item.img[0],
        imgLatex: item.img[1],
        imgMd: item.img[2],
      };
      if (Array.isArray(item.txt) && item.txt.length >= 3) {
        metrics.txtAvg = mean(item.txt);
        metrics.txtHtml = item.txt[0];
        metrics.txtLatex = item.txt[1];
        metrics.txtMd = item.txt[2];
      }
      const pMatch = item.params?.match(/^([\d.]+)\s*B/i);
      const params = pMatch ? Number(pMatch[1]) : undefined;

      rows.push({
        model: guardFrontierSnapshot(cleanName),
        score: mean(item.img),
        open: item.type ? item.type !== 'proprietary' : undefined,
        params,
        metrics,
      });
    }
    return checkedRows(rows, 10, 'TABVERSE');
  },
};

export default board;
