import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Keep nested labels as text in the containing cell. Check each original
// figure before flattening it. publishedRows verifies the flattened grid.
function flattenFigure(figure: string) {
  let depth = 0;
  const flat = figure.replace(/<\/?(?:table|t[hd]|thead|tbody|tfoot|tr)\b[^>]*>/gi, (tag) => {
    if (/^<table\b/i.test(tag)) depth++;
    const output = depth > 1 ? ' ' : tag;
    if (/^<\/table\b/i.test(tag)) depth--;
    return output;
  });
  if (depth !== 0) throw new Error('Paper table changed: unbalanced nested table');
  return flat;
}

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'cloudeval-yaml',
  paper: '2401.06786',
  terms:
    'Results from Table 4, Table 5, Table 6 of arXiv:2401.06786. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports the zero-shot unit test pass rate across the original, simplified and translated questions, shown as a percentage. PaLM-2 excluded translations. Tables 5 and 6 give pass counts, with few-shot results on the original set only.',
  stats: {
    bLEU: { name: 'BLEU', unit: 'score', better: 'higher' },
    normalizedEditDistanceScore: { name: 'Normalized edit distance score', unit: 'score', better: 'higher' },
    exactMatch: { name: 'Exact match', unit: 'score', better: 'higher' },
    keyValueExactMatch: { name: 'Key-value exact match', unit: 'score', better: 'higher' },
    keyValueWildcardMatch: { name: 'Key-value wildcard match', unit: 'score', better: 'higher' },
    originalPassed: { name: 'Original passed', unit: 'count', better: 'higher' },
    simplifiedPassed: { name: 'Simplified passed', unit: 'count', better: 'higher' },
    translatedPassed: { name: 'Translated passed', unit: 'count', better: 'higher' },
    questionDelta2: { name: 'Simplified change from original', unit: 'count', better: 'higher' },
    questionDelta3: { name: 'Translated change from original', unit: 'count', better: 'higher' },
    originalShot2: { name: 'Original passed, 1-shot', unit: 'count', better: 'higher' },
    originalShot3: { name: 'Original passed, 2-shot', unit: 'count', better: 'higher' },
    originalShot4: { name: 'Original passed, 3-shot', unit: 'count', better: 'higher' },
    originalShotDelta2: { name: 'Original change from zero-shot, 1-shot', unit: 'count', better: 'higher' },
    originalShotDelta3: { name: 'Original change from zero-shot, 2-shot', unit: 'count', better: 'higher' },
    originalShotDelta4: { name: 'Original change from zero-shot, 3-shot', unit: 'count', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '020b293b23d78cc8d490',
      rows: [2, 6, 7, 9, 10, 11, 12, 13],
      model: 1,
      score: [9, 100],
      figureDigest: 'd81441fbfce8a8d6fa09',
      setting: 'Zero-shot',
      weightRows: { '2': false, '6': true, '7': true, '9': true, '10': true, '11': true, '12': true, '13': true },
      parameterCounts: { '6': 13, '7': 34, '9': 15, '10': 7, '11': 13, '12': 7, '13': 13 },
      metrics: { bLEU: 4, normalizedEditDistanceScore: 5, exactMatch: 6, keyValueExactMatch: 7, keyValueWildcardMatch: 8 },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '0fd443632ad76e913825',
          rows: [2, 6, 7, 9, 10, 11, 12, 13],
          model: 0,
          metrics: {
            originalPassed: 1,
            simplifiedPassed: 2,
            translatedPassed: 3,
            questionDelta2: [2, 1, 'parentheses'],
            questionDelta3: [3, 1, 'parentheses'],
          },
          figureDigest: 'a0a5580932d128eb4273',
        },
      ],
    },
    {
      anchor: 'S4.T4',
      digest: '020b293b23d78cc8d490',
      rows: [3, 5, 8],
      model: 1,
      score: [9, 100],
      figureDigest: 'd81441fbfce8a8d6fa09',
      setting: 'Zero-shot',
      weightRows: { '3': false, '5': true, '8': true },
      parameterCounts: { '5': 70, '8': 7 },
      metrics: { bLEU: 4, normalizedEditDistanceScore: 5, exactMatch: 6, keyValueExactMatch: 7, keyValueWildcardMatch: 8 },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '0fd443632ad76e913825',
          rows: [3, 5, 8],
          model: 0,
          metrics: {
            originalPassed: 1,
            simplifiedPassed: 2,
            translatedPassed: 3,
            questionDelta2: [2, 1, 'parentheses'],
            questionDelta3: [3, 1, 'parentheses'],
          },
          figureDigest: 'a0a5580932d128eb4273',
        },
        {
          anchor: 'S4.T6',
          digest: '9a52bec9beab225e8193',
          rows: [2, 3, 4],
          model: 0,
          metrics: {
            originalShot2: 2,
            originalShot3: 3,
            originalShot4: 4,
            originalShotDelta2: [2, 1, 'parentheses'],
            originalShotDelta3: [3, 1, 'parentheses'],
            originalShotDelta4: [4, 1, 'parentheses'],
          },
          figureDigest: '72ca374d058d0968a6b0',
        },
      ],
    },
  ],
};
const reviewed: Record<string, string> = {
  'S4.T4': 'ea3fea05636a88a44a738b56976407a2f19f54be3291e8f461de785df155985d',
  'S4.T5': 'e8bc37fdc950f6c256ec4b6cdb02d226acce35cbbc2e7559a958c570fcec605d',
  'S4.T6': '1b5753cb808e0ffb5741d81c66f3558bfc1306b93669ca3ea6f79a17da24f081',
};

const board: Leaderboard = {
  ...publishedArxiv(config),
  async fetch() {
    const paper = await paperHtml(board.feed);
    const tables = [];
    for (const match of paper.matchAll(/<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>([\s\S]*?)<\/figure>/gi)) {
      const anchor = match[1].match(/\bid="([^"]+)"/i)?.[1] ?? '';
      if (!Object.hasOwn(reviewed, anchor)) continue;
      if (createHash('sha256').update(match[0]).digest('hex') !== reviewed[anchor])
        throw new Error('Paper table changed: ' + anchor);
      tables.push(flattenFigure(match[0]));
    }
    return publishedRows(tables.join('\n'), config.blocks);
  },
};
export default board;
