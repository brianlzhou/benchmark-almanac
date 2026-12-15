// Rapidata Relative Camera Movement ranks world and video models on scene-aware camera instructions.
import { BASE_RAPIDATA_STATS, PRICE_PER_VIDEO_SECOND_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-relative-camera-movement',
  url: 'https://www.benchmark.ai/relative-camera-movement',
  benchmarkId: 'bmk_1VvArkfuz39ibo',
  minRows: 15,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_VIDEO_SECOND_STAT },
});
