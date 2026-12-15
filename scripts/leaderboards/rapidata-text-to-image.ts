// Rapidata Text to Image ranks text-to-image generation models by pairwise human preference.
import { BASE_RAPIDATA_STATS, PRICE_PER_IMAGE_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-text-to-image',
  url: 'https://www.benchmark.ai/image',
  benchmarkId: 'bmk_1Pet6iHzbf6RQu',
  minRows: 45,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_IMAGE_STAT },
});
