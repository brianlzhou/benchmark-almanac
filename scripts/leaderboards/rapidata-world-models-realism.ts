// Rapidata World Models Realism ranks world and video models against real camera footage by human preference.
import { BASE_RAPIDATA_STATS, PRICE_PER_VIDEO_SECOND_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-world-models-realism',
  url: 'https://www.benchmark.ai/world-models-realism',
  benchmarkId: 'bmk_1U5tRyRIQPQF9I',
  minRows: 15,
  exclude: ['ground_truth_baseline'],
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_VIDEO_SECOND_STAT },
});
