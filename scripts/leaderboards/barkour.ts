import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'barkour',
  paper: '2305.14654',
  terms: 'Results from Tables III and IV of arXiv:2305.14654. The paper lists CC BY 4.0.',
  headline:
    'Table III reports the mean agility score on the full course. Section VI reports 71 trials for the combined specialist policies and 19 for Locomotion-Transformer. The reported spreads are standard deviations.',
  stats: {
    scoreSd: { name: 'Barkour score standard deviation', unit: 'score' },
    time: { name: 'Completion time', unit: 'seconds', better: 'lower' },
    timeSd: { name: 'Completion time standard deviation', unit: 'seconds' },
    velocity: { name: 'Forward velocity in m/s', unit: 'score' },
    velocitySd: { name: 'Forward velocity in m/s standard deviation', unit: 'score' },
    weaveTime: { name: 'Weave poles completion time', unit: 'seconds', better: 'lower' },
    weaveTimeSd: { name: 'Weave poles completion time standard deviation', unit: 'seconds' },
    weaveVelocity: { name: 'Weave poles forward velocity in m/s', unit: 'score' },
    weaveVelocitySd: { name: 'Weave poles forward velocity in m/s standard deviation', unit: 'score' },
    weaveSuccess: { name: 'Weave poles success', unit: '%', better: 'higher' },
    frameTime: { name: 'A-frame completion time', unit: 'seconds', better: 'lower' },
    frameTimeSd: { name: 'A-frame completion time standard deviation', unit: 'seconds' },
    frameVelocity: { name: 'A-frame forward velocity in m/s', unit: 'score' },
    frameVelocitySd: { name: 'A-frame forward velocity in m/s standard deviation', unit: 'score' },
    frameSuccess: { name: 'A-frame success', unit: '%', better: 'higher' },
    jumpTime: { name: 'Broad jump completion time', unit: 'seconds', better: 'lower' },
    jumpTimeSd: { name: 'Broad jump completion time standard deviation', unit: 'seconds' },
    jumpVelocity: { name: 'Broad jump forward velocity in m/s', unit: 'score' },
    jumpVelocitySd: { name: 'Broad jump forward velocity in m/s standard deviation', unit: 'score' },
    jumpSuccess: { name: 'Broad jump success', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T3',
      digest: '0c9256136cfdf451f83f',
      rows: [1],
      model: 0,
      score: 1,
      figureDigest: '329fd6102befab280f20',
      names: { '1': 'Barkour combined specialist policies' },
      trialCount: 71,
      metrics: { scoreSd: [1, 1, 'std'] },
    },
    {
      anchor: 'S6.T3',
      digest: '0c9256136cfdf451f83f',
      rows: [2],
      model: 0,
      score: 1,
      figureDigest: '329fd6102befab280f20',
      names: { '2': 'Locomotion-Transformer' },
      trialCount: 19,
      metrics: { scoreSd: [1, 1, 'std'] },
    },
  ],
};
const obstacles = { anchor: 'S6.T4', digest: '731f0a44b7505713b808', figureDigest: 'cae1ff34ad508276ccfa' };
function measurement(
  values: Record<string, number>,
  field: string,
  cell: string,
  suffix: 'm/s' | 'm s - 1' | 's' | '%' | '',
) {
  if (suffix && !cell.endsWith(' ' + suffix)) throw new Error('Changed unit in ' + field);
  const input = suffix ? cell.slice(0, -1 - suffix.length) : cell;
  const pair = input.match(/^(\d+(?:\.\d+)?)(?: ± (\d+(?:\.\d+)?))?$/);
  if (!pair || Boolean(pair[2]) !== Boolean(suffix !== '%')) throw new Error('Changed measurement in ' + field);
  values[field] = Number(pair[1]);
  if (pair[2]) values[field + 'Sd'] = Number(pair[2]);
}
const board: Leaderboard = {
  ...publishedArxiv(config),
  async fetch() {
    const paper = await paperHtml(board.feed);
    const scores = publishedRows(paper, config.blocks);
    const all = publishedTables(paper);
    function table(ref: { anchor: string; digest: string; figureDigest?: string }) {
      const matches = all.filter(
        (t) => t.anchor === ref.anchor && t.digest === ref.digest && t.figureDigest === ref.figureDigest,
      );
      if (matches.length !== 1) throw new Error('Paper table changed or absent: ' + ref.anchor);
      return matches[0].rows;
    }
    const full = table(config.blocks[0]);
    const details = table(obstacles);
    for (const [j, row] of scores.entries()) {
      const metrics = (row.metrics ??= {});
      const cells = full[config.blocks[j].rows[0]];
      measurement(metrics, 'time', cells[2], 's');
      measurement(metrics, 'velocity', cells[3], 'm/s');
      if (cells[0] === 'Specialist') {
        for (const [i, key] of ['weave', 'frame', 'jump'].entries()) {
          measurement(metrics, key + 'Time', details[1][i + 1], 's');
          measurement(metrics, key + 'Velocity', details[3][i + 1], key === 'jump' ? '' : 'm s - 1');
          measurement(metrics, key + 'Success', details[4][i + 1], '%');
        }
      }
    }
    return scores;
  },
};
export default board;
