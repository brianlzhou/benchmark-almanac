import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.24078';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  'Grok-4-fast': 'grok-4-fast',
  'MiniCPM-V-4.5': 'minicpm-v-4-5',
  'Gemma-3n-e4b-it': 'gemma-3n-e4b',
};

export default {
  benchmark: 'posteriq',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PosterIQ (arXiv:2603.24078, Tables 1 and 7), available under the arXiv perpetual non-exclusive license.',
  parts: {
    ocr: { name: 'OCR', group: 'Task Group' },
    font: { name: 'Font', group: 'Task Group' },
    layout: { name: 'Layout', group: 'Task Group' },
    understanding: { name: 'Understanding', group: 'Task Group' },
    overall_rating: { name: 'Overall Rating', group: 'Task Group' },
  },
  stats: {
    fontSizeRecall: { name: 'Font-size OCR word-level recall', unit: 'score', better: 'higher' },
    fontSizeRecallStd: { name: 'Font-size OCR recall standard deviation', unit: 'score', better: 'lower',
      note: 'The paper reports variability across 14 font sizes on the original 0 to 1 recall scale.' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 7\s*:/i.test(t.caption) &&
        t.rows.some((r) => /MiniCPM-V-4\.5/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('posteriq: Table 7 not found');

    const fonts = tables.find(t => /^Table 1\s*:/.test(t.caption) && t.rows[0]?.[7] === 'Font Size OCR');
    if (!fonts || fonts.rows[1]?.slice(7).join('|') !== 'W R ↑|S t d ↓') throw new Error('posteriq: font-size columns missing');
    const fontRows = new Map(fonts.rows.slice(2).map(r => [r[1], r]));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(Closed|Open)$/i.test(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [ocr, font, layout, understanding, overallRating, average] = nums;
      const fontRow = fontRows.get(raw);
      const fontSizeRecall = firstNum(fontRow?.[7]);
      const fontSizeRecallStd = firstNum(fontRow?.[8]);
      if (fontSizeRecall === undefined || fontSizeRecallStd === undefined) throw new Error('Missing font-size OCR for ' + raw);
      rows.push({
        model: KNOWN[raw] ? raw : guardSnapshot(raw),
        score: average,
        metrics: {
          ocr,
          font,
          layout,
          understanding,
          overall_rating: overallRating,
          fontSizeRecall, fontSizeRecallStd,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`posteriq: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
