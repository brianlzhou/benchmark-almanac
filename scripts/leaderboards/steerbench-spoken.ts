// SteerBench evaluates spoken full-duplex dialogue models on following spoken instructions about tone, persona, style, and speed.
// Reads Table 10 from the SteerDuplex arXiv HTML paper, reporting Audio All-Pass Rate (Audio APR %) across evaluated full-duplex systems.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2609.12623';
const meanVal = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);

const board: Leaderboard = {
  benchmark: 'steerbench-spoken',
  url: 'https://arxiv.org/abs/2609.12623',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Audio All-Pass Rate (Audio APR %) on SteerBench from Table 10, judged by Gemini 3.6 Flash.',
  stats: {
    turnOnsetWeight: { name: 'SFT turn onset weight', unit: 'score', note: 'Table 3 gives the supervised training weights for SteerDuplex.' },
    backchannelOnsetWeight: { name: 'SFT backchannel onset weight', unit: 'score' },
  },
  aliases: {
    'Moshi': 'moshi',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const table = tables.find(
      (t) => t[0]?.[0] === 'System' && t[0]?.[1] === 'Audio APR (%)',
    );
    if (!table) throw new Error('SteerBench Table 10 missing');
    // The Table 10 caption applies only to the supervised SteerDuplex entry.
    if (!/SFT averages three runs;[\s\S]{1,320}denotes population standard deviation/.test(html))
      throw new Error('SteerBench repetition protocol changed');
    const sft = tables.find(t => t[0]?.join('|') === 'Setting|Value')
      ?.find(r => r[0] === 'Turn / backchannel onset weight')?.[1].match(/^(\d+\.\d+)\/(\d+\.\d+)$/);
    const artifacts = tables.find(t => t[0]?.join('|') === 'Artifact|Role|License / terms|Use in this work');
    if (!sft || !artifacts) throw new Error('Missing supervised weights or license table');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').replace(/\s*\(ours\)/i, '').trim();
      const score = meanVal(r[1]);
      if (!model || score === undefined) continue;
      if (model === 'SteerDuplex') {
        const sd = r[1].match(/\\pm(\d+\.\d+)$/);
        if (!sd) throw new Error('SteerDuplex APR spread missing');
        rows.push({ model, score, trials: 3, metrics: {
          std: Number(sd[1]), turnOnsetWeight: Number(sft[1]), backchannelOnsetWeight: Number(sft[2]),
        } });
      } else {
        const entry = artifacts.find(a => a[0] === r[0] && /baseline$/i.test(a[1]));
        if (!entry?.[2] || !/open-weight/i.test(entry[3])) throw new Error('Missing baseline model terms');
        rows.push({ model, score, open: true, license: entry[2] });
      }
    }
    return checked(rows, 3);
  },
};

export default board;
