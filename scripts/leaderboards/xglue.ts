// XGLUE evaluates cross-lingual language understanding (9 tasks) and generation (2 tasks) across 19 languages.
// The official Microsoft XGLUE leaderboard publishes separate Understanding and Generation rankings
// with per-task scores, submission dates, and parameter counts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://microsoft.github.io/XGLUE/';

const U_TASKS = ['ner', 'pos', 'nc', 'mlqa', 'xnli', 'paws_x', 'qadsm', 'wpr', 'qam'] as const;
const U_NAMES = ['NER', 'POS', 'NC', 'MLQA', 'XNLI', 'PAWS-X', 'QADSM', 'WPR', 'QAM'] as const;

function parseParamsBillions(s: string): number | undefined {
  const m = s.match(/(\d+(?:\.\d+)?)\s*([MB])/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'B' ? v : Number((v / 1000).toFixed(4));
}

function splitModelSubmitter(raw: string): { model: string; submitter?: string } {
  const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!m) return { model: raw.trim() };
  return { model: m[1].trim(), submitter: m[2].trim() };
}

const board: Leaderboard = {
  benchmark: 'xglue',
  url: feed,
  feed,
  terms: 'Public official XGLUE leaderboard published by Microsoft at https://microsoft.github.io/XGLUE/.',
  headline: 'Understanding rows use the official XGLUE-Understanding average across 9 tasks and Generation rows use the official XGLUE-Generation average across QG and NTG.',
  parts: {
    ...Object.fromEntries(U_TASKS.map((k, i) => [k, { name: U_NAMES[i], group: 'Understanding', unit: 'score', better: 'higher' }])),
    qg: { name: 'QG', group: 'Generation', unit: 'score', better: 'higher' },
    ntg: { name: 'NTG', group: 'Generation', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const parsed = tables(html);
    if (parsed.length < 3) throw new Error(`Expected at least 3 tables on XGLUE leaderboard, got ${parsed.length}`);

    const rows: LeaderboardRow[] = [];

    const uTable = parsed[0];
    if (!uTable[0]?.some((c) => c.text.includes('XGLUE-Understanding'))) {
      throw new Error('Missing XGLUE Understanding table');
    }
    for (const tr of uTable.slice(1)) {
      const cells = tr.map((c) => c.text.trim());
      if (cells.length < 14) continue;
      // Note: Rank column is an auto-numbered CSS cell omitted from text cells or present, so align from end.
      const offset = cells.length - 14;
      const { model, submitter } = splitModelSubmitter(cells[offset]);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(cells[offset + 1]) ? cells[offset + 1] : undefined;
      const params = parseParamsBillions(cells[offset + 3]);
      const metrics: Record<string, number> = {};
      U_TASKS.forEach((k, i) => { metrics[k] = Number(cells[offset + 4 + i]); });
      rows.push({
        model,
        ...(submitter ? { submitter } : {}),
        ...(date ? { date } : {}),
        ...(params ? { params } : {}),
        setting: 'Understanding (9 tasks)',
        score: Number(cells[offset + 13]),
        metrics,
      });
    }

    const gTable = parsed[2];
    if (!gTable[0]?.some((c) => c.text.includes('XGLUE-Generation'))) {
      throw new Error('Missing XGLUE Generation table');
    }
    for (const tr of gTable.slice(1)) {
      const cells = tr.map((c) => c.text.trim());
      if (cells.length < 7) continue;
      const offset = cells.length - 7;
      const { model, submitter } = splitModelSubmitter(cells[offset]);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(cells[offset + 1]) ? cells[offset + 1] : undefined;
      const params = parseParamsBillions(cells[offset + 3]);
      rows.push({
        model,
        ...(submitter ? { submitter } : {}),
        ...(date ? { date } : {}),
        ...(params ? { params } : {}),
        setting: 'Generation (2 tasks)',
        score: Number(cells[offset + 6]),
        metrics: {
          qg: Number(cells[offset + 4]),
          ntg: Number(cells[offset + 5]),
        },
      });
    }

    return checked(rows, 6);
  },
};

export default board;
