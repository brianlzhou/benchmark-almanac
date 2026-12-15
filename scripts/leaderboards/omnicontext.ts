import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'omnicontext',
  paper: '2506.18871',
  terms: 'Results from Tables 2, 4 and 7–9 of arXiv:2506.18871. The paper lists CC BY 4.0.',
  headline:
    'Table 4 compares in-context image generation. It reports a mean for eight models and separates single subjects, multiple subjects and scenes. Two systems lack an average. Appendix measures retain their own table values. Table 8 gives OmniGen2 a multiple-object score of 7.80 while Table 4 gives 7.91.',
  parts: {
    singleCharacter: { name: 'Single character', unit: 'score', better: 'higher' },
    singleObject: { name: 'Single object', unit: 'score', better: 'higher' },
    multipleCharacters: { name: 'Multiple characters', unit: 'score', better: 'higher' },
    multipleObjects: { name: 'Multiple objects', unit: 'score', better: 'higher' },
    multipleSubjectsWithBothTypes: { name: 'Multiple subjects with both types', unit: 'score', better: 'higher' },
    sceneWithCharacter: { name: 'Scene with character', unit: 'score', better: 'higher' },
    sceneWithObject: { name: 'Scene with object', unit: 'score', better: 'higher' },
    sceneWithBothTypes: { name: 'Scene with both types', unit: 'score', better: 'higher' },
    singleAverage: { name: 'Single', unit: 'score', group: 'Task type', better: 'higher' },
    multipleAverage: { name: 'Multiple', unit: 'score', group: 'Task type', better: 'higher' },
    sceneAverage: { name: 'Scene', unit: 'score', group: 'Task type', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [3],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: {},
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
    },
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [4],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: {},
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
      supplements: [
        {
          anchor: 'S5.T2',
          digest: 'aa039bc6c19c549447de',
          figureDigest: 'a7be1c06e9377d0f2af1',
          rows: [25],
          model: 0,
          metrics: { singleAverage: 9, multipleAverage: 10, sceneAverage: 11 },
          labels: { 'Gemini-2.5-Flash-Image': 'Gemini 2.5 Flash Image' },
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [5],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: { '5': 'GPT-4o image generation (snapshot unspecified)' },
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
      supplements: [
        {
          anchor: 'S9.T7',
          digest: '5c6ce2e82e5f47c95970',
          figureDigest: '578e098760eb587ab6dd',
          rows: [5],
          model: 0,
          metrics: {
            singleCharacterPF: 1,
            singleCharacterSC: 2,
            singleObjectPF: 4,
            singleObjectSC: 5,
            singleAveragePF: 7,
            singleAverageSC: 8,
            singleAverage: 9,
          },
        },
        {
          anchor: 'S9.T8',
          digest: '8138675711de6973a231',
          figureDigest: '9ba7d45b019c4581dafc',
          rows: [4],
          model: 0,
          metrics: {
            multipleCharacterPF: 1,
            multipleCharacterSC: 2,
            multipleObjectPF: 4,
            multipleObjectSC: 5,
            multipleBothPF: 7,
            multipleBothSC: 8,
            multipleAveragePF: 10,
            multipleAverageSC: 11,
            multipleAverage: 12,
            table8Object: 6,
          },
        },
        {
          anchor: 'S9.T9',
          digest: 'dc500c2dece7efb1bde0',
          figureDigest: '9eac991c2a94dd1fbdab',
          rows: [4],
          model: 0,
          metrics: {
            sceneCharacterPF: 1,
            sceneCharacterSC: 2,
            sceneObjectPF: 4,
            sceneObjectSC: 5,
            sceneBothPF: 7,
            sceneBothSC: 8,
            sceneAveragePF: 10,
            sceneAverageSC: 11,
            sceneAverage: 12,
          },
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [7, 8],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: {},
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
      supplements: [
        {
          anchor: 'S9.T7',
          digest: '5c6ce2e82e5f47c95970',
          figureDigest: '578e098760eb587ab6dd',
          rows: [7, 8],
          model: 0,
          metrics: {
            singleCharacterPF: 1,
            singleCharacterSC: 2,
            singleObjectPF: 4,
            singleObjectSC: 5,
            singleAveragePF: 7,
            singleAverageSC: 8,
            singleAverage: 9,
          },
        },
        {
          anchor: 'S9.T8',
          digest: '8138675711de6973a231',
          figureDigest: '9ba7d45b019c4581dafc',
          rows: [5, 6],
          model: 0,
          metrics: {
            multipleCharacterPF: 1,
            multipleCharacterSC: 2,
            multipleObjectPF: 4,
            multipleObjectSC: 5,
            multipleBothPF: 7,
            multipleBothSC: 8,
            multipleAveragePF: 10,
            multipleAverageSC: 11,
            multipleAverage: 12,
            table8Object: 6,
          },
        },
        {
          anchor: 'S9.T9',
          digest: 'dc500c2dece7efb1bde0',
          figureDigest: '9eac991c2a94dd1fbdab',
          rows: [5, 6],
          model: 0,
          metrics: {
            sceneCharacterPF: 1,
            sceneCharacterSC: 2,
            sceneObjectPF: 4,
            sceneObjectSC: 5,
            sceneBothPF: 7,
            sceneBothSC: 8,
            sceneAveragePF: 10,
            sceneAverageSC: 11,
            sceneAverage: 12,
          },
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [9],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: {},
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
      supplements: [
        {
          anchor: 'S5.T2',
          digest: 'aa039bc6c19c549447de',
          figureDigest: 'a7be1c06e9377d0f2af1',
          rows: [24],
          model: 0,
          metrics: { singleAverage: 9, multipleAverage: 10, sceneAverage: 11 },
          labels: {},
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: 'fd0dfb3fc96f5c8370c1',
      rows: [10, 11],
      model: 0,
      score: 9,
      figureDigest: 'aab8c726cee10a437fee',
      names: {},
      metrics: {
        singleCharacter: 1,
        singleObject: 2,
        multipleCharacters: 3,
        multipleObjects: 4,
        multipleSubjectsWithBothTypes: 5,
        sceneWithCharacter: 6,
        sceneWithObject: 7,
        sceneWithBothTypes: 8,
      },
      supplements: [
        {
          anchor: 'S9.T7',
          digest: '5c6ce2e82e5f47c95970',
          figureDigest: '578e098760eb587ab6dd',
          rows: [9, 10],
          model: 0,
          metrics: {
            singleCharacterPF: 1,
            singleCharacterSC: 2,
            singleObjectPF: 4,
            singleObjectSC: 5,
            singleAveragePF: 7,
            singleAverageSC: 8,
            singleAverage: 9,
          },
        },
        {
          anchor: 'S9.T8',
          digest: '8138675711de6973a231',
          figureDigest: '9ba7d45b019c4581dafc',
          rows: [7, 8],
          model: 0,
          metrics: {
            multipleCharacterPF: 1,
            multipleCharacterSC: 2,
            multipleObjectPF: 4,
            multipleObjectSC: 5,
            multipleBothPF: 7,
            multipleBothSC: 8,
            multipleAveragePF: 10,
            multipleAverageSC: 11,
            multipleAverage: 12,
            table8Object: 6,
          },
        },
        {
          anchor: 'S9.T9',
          digest: 'dc500c2dece7efb1bde0',
          figureDigest: '9eac991c2a94dd1fbdab',
          rows: [7, 8],
          model: 0,
          metrics: {
            sceneCharacterPF: 1,
            sceneCharacterSC: 2,
            sceneObjectPF: 4,
            sceneObjectSC: 5,
            sceneBothPF: 7,
            sceneBothSC: 8,
            sceneAveragePF: 10,
            sceneAverageSC: 11,
            sceneAverage: 12,
          },
        },
      ],
    },
  ],
  stats: {
    singleCharacterPF: { name: 'Single · character · prompt following', unit: 'score', better: 'higher' },
    singleCharacterSC: { name: 'Single · character · subject consistency', unit: 'score', better: 'higher' },
    singleObjectPF: { name: 'Single · object · prompt following', unit: 'score', better: 'higher' },
    singleObjectSC: { name: 'Single · object · subject consistency', unit: 'score', better: 'higher' },
    singleAveragePF: { name: 'Single · average · prompt following', unit: 'score', better: 'higher' },
    singleAverageSC: { name: 'Single · average · subject consistency', unit: 'score', better: 'higher' },
    multipleCharacterPF: { name: 'Multiple · character · prompt following', unit: 'score', better: 'higher' },
    multipleCharacterSC: { name: 'Multiple · character · subject consistency', unit: 'score', better: 'higher' },
    multipleObjectPF: { name: 'Multiple · object · prompt following', unit: 'score', better: 'higher' },
    multipleObjectSC: { name: 'Multiple · object · subject consistency', unit: 'score', better: 'higher' },
    multipleBothPF: { name: 'Multiple · both · prompt following', unit: 'score', better: 'higher' },
    multipleBothSC: { name: 'Multiple · both · subject consistency', unit: 'score', better: 'higher' },
    multipleAveragePF: { name: 'Multiple · average · prompt following', unit: 'score', better: 'higher' },
    multipleAverageSC: { name: 'Multiple · average · subject consistency', unit: 'score', better: 'higher' },
    table8Object: {
      name: 'Multiple objects · Table 8 overall',
      unit: 'score',
      better: 'higher',
      note: 'The Table 8 component panel differs from Table 4 for OmniGen2.',
    },
    sceneCharacterPF: { name: 'Scene · character · prompt following', unit: 'score', better: 'higher' },
    sceneCharacterSC: { name: 'Scene · character · subject consistency', unit: 'score', better: 'higher' },
    sceneObjectPF: { name: 'Scene · object · prompt following', unit: 'score', better: 'higher' },
    sceneObjectSC: { name: 'Scene · object · subject consistency', unit: 'score', better: 'higher' },
    sceneBothPF: { name: 'Scene · both · prompt following', unit: 'score', better: 'higher' },
    sceneBothSC: { name: 'Scene · both · subject consistency', unit: 'score', better: 'higher' },
    sceneAveragePF: { name: 'Scene · average · prompt following', unit: 'score', better: 'higher' },
    sceneAverageSC: { name: 'Scene · average · subject consistency', unit: 'score', better: 'higher' },
    sizeFirst: {
      name: 'First component parameters',
      unit: 'billions',
      note: 'Table 2 identifies the starred pairs as text then image. The Qwen pair lacks that mark and retains the printed order.',
    },
    sizeSecond: {
      name: 'Second component parameters',
      unit: 'billions',
      note: 'Table 2 identifies the starred pairs as text then image. The Qwen pair lacks that mark and retains the printed order.',
    },
  },
};
const paper = publishedArxiv(config);

export default {
  ...paper,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    function grid(anchor: string, digest: string, figureDigest: string) {
      const found = tables.filter((t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest);
      if (found.length !== 1) throw new Error('Review table ' + anchor);
      return found[0].rows;
    }

    const sizes = grid('S5.T2', 'aa039bc6c19c549447de', 'a7be1c06e9377d0f2af1');
    for (const i of [22, 24, 26, 27]) {
      const [name, label] = sizes[i];
      const matches = rows.filter((r) => r.model === name);
      if (matches.length !== 1 || !matches[0].metrics) throw new Error('Review Table 2 model');
      const row = matches[0];
      if (name === 'OmniGen') {
        const value = label.match(/^(\d+\.\d+)B$/);
        if (!value || row.params !== undefined) throw new Error('Review OmniGen parameter count');
        row.params = Number(value[1]);
      } else {
        const values = label.match(/^(\d+)B \+ (\d+)B(?: ∗)?$/);
        if (!values) throw new Error('Review component sizes');
        row.metrics!.sizeFirst = Number(values[1]);
        row.metrics!.sizeSecond = Number(values[2]);
      }
    }

    return rows;
  },
} satisfies Leaderboard;
