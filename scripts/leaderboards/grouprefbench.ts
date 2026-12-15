import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'grouprefbench',
  paper: '2611.41197',
  terms: 'Results from Tables 2 and S1 through S3 of arXiv:2611.41197. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 2 combines nine metrics into a weighted total across each model’s valid videos. Table S1 also gives the score on the 229 videos shared by all models.',
  stats: {
    faceSimilarity: { name: 'Face similarity', unit: 'score', better: 'higher' },
    identityCoverage: { name: 'Identity coverage', unit: 'score', better: 'higher' },
    countAccuracy: { name: 'Count accuracy', unit: 'score', better: 'higher' },
    temporalIdentity: { name: 'Temporal identity', unit: 'score', better: 'higher' },
    garmentSimilarity: { name: 'Garment similarity', unit: 'score', better: 'higher' },
    imageQuality: { name: 'Image quality', unit: 'score', better: 'higher' },
    aestheticScore: { name: 'Aesthetic score', unit: 'score', better: 'higher' },
    actionFollowing: { name: 'Action following', unit: 'score', better: 'higher' },
    otherInstructions: { name: 'Other instructions', unit: 'score', better: 'higher' },
    videos: { name: 'Videos evaluated', unit: 'count' },
    shared: { name: 'Total on shared videos', unit: 'score', better: 'higher' },
    actionCoverage: { name: 'Action coverage', unit: '%', better: 'higher' },
    conditional: { name: 'Conditional action score', unit: 'score', better: 'higher' },
    sharedFaceSimilarity: { name: 'Shared videos · Face similarity', unit: 'score', better: 'higher' },
    sharedIdentityCoverage: { name: 'Shared videos · Identity coverage', unit: 'score', better: 'higher' },
    sharedCountAccuracy: { name: 'Shared videos · Count accuracy', unit: 'score', better: 'higher' },
    sharedTemporalIdentity: { name: 'Shared videos · Temporal identity', unit: 'score', better: 'higher' },
    sharedGarmentSimilarity: { name: 'Shared videos · Garment similarity', unit: 'score', better: 'higher' },
    sharedImageQuality: { name: 'Shared videos · Image quality', unit: 'score', better: 'higher' },
    sharedAestheticScore: { name: 'Shared videos · Aesthetic score', unit: 'score', better: 'higher' },
    sharedActionFollowing: { name: 'Shared videos · Action following', unit: 'score', better: 'higher' },
    sharedOtherInstructions: { name: 'Shared videos · Other instructions', unit: 'score', better: 'higher' },
    sharedVideos: { name: 'Shared videos · Videos evaluated', unit: 'count' },
  },
  blocks: [
    {
      anchor: 'S6.T2',
      digest: '7b3f328f796e404ac71c',
      rows: [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
      model: 0,
      score: 2,
      figureDigest: '1237cbf9922e39ec7c6f',
      weightRows: {
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '16': true,
        '17': true,
        '18': true,
        '19': true,
        '20': true,
        '21': true,
        '22': true,
        '23': true,
      },
      parameterCounts: {
        '9': 14.0,
        '10': 5.0,
        '11': 14.0,
        '12': 8.3,
        '13': 14.0,
        '14': 14.0,
        '15': 1.3,
        '16': 14.0,
        '17': 13.0,
        '18': 13.0,
        '19': 14.0,
        '20': 33.0,
        '21': 1.3,
        '22': 14.0,
        '23': 33.0,
      },
      metrics: {
        faceSimilarity: 3,
        identityCoverage: 4,
        countAccuracy: 5,
        temporalIdentity: 6,
        garmentSimilarity: 7,
        imageQuality: 8,
        aestheticScore: 9,
        actionFollowing: 10,
        otherInstructions: 11,
        videos: 1,
      },
      supplements: [
        {
          anchor: 'A1.T1',
          digest: '704c306700ac48de464d',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
          model: 0,
          metrics: {
            shared: 2,
            sharedFaceSimilarity: 3,
            sharedIdentityCoverage: 4,
            sharedCountAccuracy: 5,
            sharedTemporalIdentity: 6,
            sharedGarmentSimilarity: 7,
            sharedImageQuality: 8,
            sharedAestheticScore: 9,
            sharedActionFollowing: 10,
            sharedOtherInstructions: 11,
            sharedVideos: 1,
          },
          figureDigest: '4053e470523ccab311f4',
        },
        {
          anchor: 'A1.T2',
          digest: '9ec90e8ee29514339cdb',
          rows: [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
          model: 0,
          metrics: { actionCoverage: [2, 100], conditional: 3 },
          figureDigest: 'f7a90f606aadfc82bd5d',
        },
      ],
    },
  ],
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const protocols = reviewed('A1.T3', '3239a5403a4f19b2e9f4', '7755487e1466709504a7');

    // Table 2 has five commercial rows. S3 groups those systems together and explicitly
    // groups the three GroupRef variants. Other S3 labels apply to the listed family sizes.
    const protocolRows: Record<string, [number, string]> = {
      'Seedance-2.5': [6, 'Proprietary Systems'],
      'MiniMax-H3': [6, 'Proprietary Systems'],
      'HappyHorse-1.1': [6, 'Proprietary Systems'],
      'Kling-4.0': [6, 'Proprietary Systems'],
      'Wan-3.0': [6, 'Proprietary Systems'],
      'BindWeave-14B': [3, 'BindWeave'],
      'LoomVideo-5B': [1, 'LoomVideo'],
      'MAGREF-14B': [4, 'MAGREF'],
      'OmniWeaving-8.3B': [3, 'OmniWeaving'],
      'VACE-14B': [1, 'VACE'],
      'Kaleido-14B': [1, 'Kaleido'],
      'RefAlign-1.3B': [1, 'RefAlign'],
      'RefAlign-14B': [1, 'RefAlign'],
      'UniVideo-13B': [1, 'UniVideo'],
      'VINO-13B': [1, 'VINO'],
      'Phantom-14B': [2, 'Phantom'],
      'MiniMax-H3-33B': [2, 'MiniMax-H3-33B'],
      'GroupRef-1.3B': [5, 'GroupRef Variants'],
      'GroupRef-14B': [5, 'GroupRef Variants'],
      'GroupRef-33B': [5, 'GroupRef Variants'],
    };
    for (const row of result) {
      const link = protocolRows[row.model];
      if (!link || row.setting !== undefined) throw new Error('Unpaired GroupRef system ' + row.model);
      const [protocol, systems] = protocols[link[0]];
      if (!protocol || !systems.split(', ').includes(link[1])) throw new Error('Missing S3 protocol for ' + row.model);
      row.setting = protocol;
    }

    return result;
  },
};
export default board;
