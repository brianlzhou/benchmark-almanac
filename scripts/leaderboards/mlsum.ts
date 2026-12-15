// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by
// this importer. MLSUM evaluates multilingual news summarization across five languages: French,
// German, Spanish, Russian, and Turkish (the EN column in Table 2 is CNN/Daily Mail shown for
// comparison and is excluded from the MLSUM average). Table 2 reports ROUGE-L and METEOR scores
// across all five MLSUM languages. Skipping the Random, Lead_3, and Oracle baselines, this
// importer computes the five-language plain mean of ROUGE-L for TextRank, Pointer Generator, and
// M-BERT, keeping each language's ROUGE-L in parts and the five-language mean METEOR as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.emnlp-main.647.pdf';

const langs = [
  ['fr', 'French'],
  ['de', 'German'],
  ['es', 'Spanish'],
  ['ru', 'Russian'],
  ['tr', 'Turkish'],
] as const;

const board: Leaderboard = {
  benchmark: 'mlsum',
  static: 'paper',
  url: 'https://aclanthology.org/2020.emnlp-main.647/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2020.emnlp-main.647/.',
  headline: 'The paper reports no overall score, so this is the plain mean of ROUGE-L across the five MLSUM languages (FR, DE, ES, RU, TR) in Table 2.',
  parts: Object.fromEntries(langs.map(([k, name]) => [k, { name, group: 'Language', unit: 'score' }])),
  stats: {
    meanMeteor: { name: 'Mean METEOR (5 languages)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 2: ROUGE-L (METEOR) scores obtained by the models')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('Pointer Generator') || !block.includes('M-BERT')) {
      throw new Error('MLSUM Table 2 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(TextRank|Pointer Generator|M-BERT)\s+((?:\d+(?:\.\d+)?\s+\(\d+(?:\.\d+)?\)\s*){6})$/);
      if (!m) continue;
      const model = m[1];
      const pairs = [...m[2].matchAll(/(\d+(?:\.\d+)?)\s+\((\d+(?:\.\d+)?)\)/g)].map((x) => [Number(x[1]), Number(x[2])]);
      if (pairs.length !== 6) continue;
      // First 5 columns are MLSUM languages (FR, DE, ES, RU, TR), and column 6 is CNN/DM (EN)
      const rls = pairs.slice(0, 5).map((p) => p[0]);
      const meteors = pairs.slice(0, 5).map((p) => p[1]);
      const avg = (xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));
      const metrics: Record<string, number> = { meanMeteor: avg(meteors) };
      langs.forEach(([k], i) => { metrics[k] = rls[i]; });
      rows.push({ model, score: avg(rls), metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
