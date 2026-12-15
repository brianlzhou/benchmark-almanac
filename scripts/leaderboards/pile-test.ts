// The Pile (arXiv:2101.00027, Table 2) with Stanford HELM Classic runs: bits per byte (BPB, lower is better)
// across all 22 component corpora for GPT-2 and GPT-3 models, plus additional models evaluated in HELM Classic.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';
import { withHelm } from '../lib/boards/helm.ts';

const FEED = 'https://arxiv.org/html/2101.00027';

const PART_KEYS: [string, string][] = [
  ['pileCc', 'Pile-CC'],
  ['pubmedCentral', 'PubMed Central'],
  ['books3', 'Books3'],
  ['openWebText2', 'OpenWebText2'],
  ['arxiv', 'ArXiv'],
  ['github', 'Github'],
  ['freeLaw', 'FreeLaw'],
  ['stackExchange', 'Stack Exchange'],
  ['usptoBackgrounds', 'USPTO Backgrounds'],
  ['pubmedAbstracts', 'PubMed Abstracts'],
  ['gutenberg', 'Gutenberg (PG-19)'],
  ['openSubtitles', 'OpenSubtitles'],
  ['wikipedia', 'Wikipedia (en)'],
  ['dmMathematics', 'DM Mathematics'],
  ['ubuntuIrc', 'Ubuntu IRC'],
  ['bookCorpus2', 'BookCorpus2'],
  ['euroParl', 'EuroParl'],
  ['hackerNews', 'HackerNews'],
  ['youtubeSubtitles', 'YoutubeSubtitles'],
  ['philPapers', 'PhilPapers'],
  ['nihExporter', 'NIH ExPorter'],
  ['enronEmails', 'Enron Emails'],
];

const LABEL_TO_KEY = new Map(PART_KEYS.map(([k, label]) => [label.toLowerCase(), k]));

const base: Leaderboard = {
  benchmark: 'pile-test',
  static: 'paper',
  url: 'https://arxiv.org/abs/2101.00027',
  feed: FEED,
  terms: 'Static paper table from arXiv:2101.00027; arXiv non-exclusive distribution license.',
  headline: 'Bits per byte (BPB) on The Pile test set (lower is better), Table 2.',
  parts: Object.fromEntries(PART_KEYS),
  aliases: {
    'GPT-2 xl': 'gpt-2-1-5b',
    'GPT-3 ada': 'gpt-3-medium',
    'GPT-3 babbage': 'gpt-3-xl-babbage',
    'GPT-3 curie': 'gpt-3-6-7b',
    'GPT-3 davinci': 'gpt-3-175b-davinci',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 24 &&
          t[0].length === 9 &&
          /Component/i.test(t[0][0] ?? '') &&
          /The Pile/i.test(t[t.length - 1][0] ?? ''),
      );
    if (!tbl) throw new Error('arXiv:2101.00027 Table 2 not found');
    const families = tbl[0].map((c) => c.trim());
    const sizes = tbl[1].map((c) => c.trim());
    const models = families.slice(1).map((fam, idx) => `${fam} ${sizes[idx + 1]}`.trim());
    const metricsByModel: Record<string, number>[] = models.map(() => ({}));
    const overall: (number | undefined)[] = models.map(() => undefined);

    for (let r = 2; r < tbl.length; r++) {
      const label = (tbl[r][0] ?? '').trim();
      if (/^The Pile$/i.test(label)) {
        for (let c = 1; c < tbl[r].length; c++) overall[c - 1] = num(tbl[r][c]);
        continue;
      }
      const key = LABEL_TO_KEY.get(label.toLowerCase());
      if (!key) continue;
      for (let c = 1; c < tbl[r].length; c++) {
        const v = num(tbl[r][c]);
        if (v !== undefined) metricsByModel[c - 1][key] = v;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const v = overall[i];
      if (v === undefined) continue;
      rows.push({ model: models[i], score: v, metrics: metricsByModel[i] });
    }
    return checked(rows, 8);
  },
};

export default withHelm(base, {
  url: 'https://crfm.stanford.edu/helm/classic/latest/#/groups/the_pile',
  table: { project: 'classic', group: 'the_pile', table: 'The Pile', column: 'BPB', scale: 1 },
  latency: false,
});
