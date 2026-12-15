// Rapidata SVG Generation ranks models producing SVGs from text prompts by human preference.
import { BASE_RAPIDATA_STATS, PRICE_PER_MTOK_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-svg',
  url: 'https://www.benchmark.ai/svg',
  benchmarkId: 'bmk_1MFkc3sXfbKCqf',
  minRows: 60,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_MTOK_STAT },
});
