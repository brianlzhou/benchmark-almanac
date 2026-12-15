// Rapidata Text to 3D with LLM Code ranks language models building 3D objects in three.js by human preference.
import { BASE_RAPIDATA_STATS, PRICE_PER_MTOK_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-text-to-3d-code',
  url: 'https://www.benchmark.ai/text-to-3d-code',
  benchmarkId: 'bmk_1YVpXgN69Mv8I9',
  minRows: 30,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_MTOK_STAT },
});
