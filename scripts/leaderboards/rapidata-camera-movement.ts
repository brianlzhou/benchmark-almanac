// Rapidata Camera Movement Benchmark ranks world and video models on scene-independent camera instructions.
import { BASE_RAPIDATA_STATS, PRICE_PER_VIDEO_SECOND_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-camera-movement',
  url: 'https://www.benchmark.ai/camera-movement',
  benchmarkId: 'bmk_1Tv91mr3qi4xPE',
  minRows: 15,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_VIDEO_SECOND_STAT },
});
