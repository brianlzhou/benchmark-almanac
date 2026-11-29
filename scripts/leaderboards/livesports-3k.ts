import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2504.16030';

function cleanModel(raw: string): string {
  return raw
    .replace(/\s*\(\s*Thinker\s*\)/i, '')
    .replace(/\s+(?:GPT-4o\s+2024|[A-Z][a-z]+\s+et\s+al\.\s+\d{4}[a-z]?)$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'livesports-3k',
  url: 'https://arxiv.org/abs/2504.16030',
  feed: FEED,
  static: 'paper',
  terms: 'Main evaluation table published in the LiveCC / LiveSports-3K paper on arXiv (2504.16030).',
  headline: 'Overall accuracy on LiveSports-3K-QA across OCR, Who, When and What questions, with LiveSports-3K-CC closed-captioning win rate against GPT-4o reported alongside.',
  aliases: {
    'GPT-4o-08-06': 'gpt-4o-aug-2024',
    'LLaVA-OV-72B': 'llava-onevision-72b',
    'LLaVA-Video-72B': 'llava-video-72b-qwen2',
    'LLaVA-Video-7B': 'llava-video-7b-qwen2',
    'InternLM-XC2.5-7B': 'internlm-xcomposer2-5-7b',
  },
  parts: {
    ocr: 'OCR',
    who: 'Who',
    when: 'When',
    what: 'What',
  },
  stats: {
    ccWinRate: {
      name: 'CC win rate vs GPT-4o',
      unit: '%',
      better: 'higher',
      note: 'Streaming closed-captioning win rate against GPT-4o on LiveSports-3K-CC.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);
    const main = ts.find(
      (t) =>
        t.length >= 14 &&
        t[0]?.some((c) => /LiveSports-3K/i.test(c.text)) &&
        t.some((r) => r.some((c) => /LiveCC-7B-Instruct/.test(c.text))),
    );
    if (!main) throw new Error('LiveSports-3K main table not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < main.length; i++) {
      const cells = main[i].length === 9 ? main[i].slice(1) : main[i];
      if (cells.length < 8) continue;

      const model = cleanModel(cells[0].text);
      if (!model) continue;

      const score = num(cells[3].text);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cc = num(cells[2].text);
      const ocr = num(cells[4].text);
      const who = num(cells[5].text);
      const when = num(cells[6].text);
      const what = num(cells[7].text);
      if (cc !== undefined) metrics.ccWinRate = cc;
      if (ocr !== undefined) metrics.ocr = ocr;
      if (who !== undefined) metrics.who = who;
      if (when !== undefined) metrics.when = when;
      if (what !== undefined) metrics.what = what;

      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
