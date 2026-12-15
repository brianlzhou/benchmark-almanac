// ReXrank: public radiology AI leaderboard on chest X-ray report generation (ReXGradient private test set).
// Reads the Findings private test table (#testResultsPrivate) on rexrank.ai ranked by CRIMSON score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://rexrank.ai/';

const board: Leaderboard = {
  benchmark: 'rexrank',
  url: PAGE,
  feed: PAGE,
  headline: 'CRIMSON clinical report generation score on the ReXGradient private test set (Findings), matching the flagship leaderboard ranking.',
  terms: 'Published publicly by Rajpurkar Lab on rexrank.ai with no robots.txt restrictions.',
  stats: {
    invRadCliQ: { name: '1/RadCliQ-v1', unit: 'score', better: 'higher', note: 'Inverse RadCliQ-v1 composite radiology report metric.' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    sembScore: { name: 'SembScore', unit: 'score', better: 'higher' },
    radGraph: { name: 'RadGraph', unit: 'score', better: 'higher' },
    rateScore: { name: 'RaTEScore', unit: 'score', better: 'higher' },
    green: { name: 'GREEN', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tbodyMatch = html.match(/<tbody\b[^>]*id="testResultsPrivate"[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) throw new Error('ReXrank testResultsPrivate tbody missing');

    const rows: LeaderboardRow[] = [];
    for (const tr of tbodyMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (cells.length < 10) continue;
      // Extract model name without institution subtitle
      const modelHtml = cells[1].replace(/<p\b[^>]*class="institution"[^>]*>[\s\S]*?<\/p>/gi, '');
      const rawModel = text(modelHtml).trim();
      const orgMatch = cells[1].match(/<p\b[^>]*class="institution"[^>]*>([\s\S]*?)<\/p>/i);
      const submitter = orgMatch ? text(orgMatch[1]).trim() : undefined;
      const linkMatch = cells[1].match(/href="(https?:\/\/[^"]+)"/i);
      const crimson = num(text(cells[2]));
      if (!rawModel || crimson === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['invRadCliQ', 3],
        ['bleu', 4],
        ['bertScore', 5],
        ['sembScore', 6],
        ['radGraph', 7],
        ['rateScore', 8],
        ['green', 9],
      ];
      for (const [k, idx] of cols) {
        const v = num(text(cells[idx]));
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score: crimson,
        submitter: submitter || undefined,
        link: linkMatch?.[1],
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'ReXrank');
  },
};

export default board;
