// Rapidata LLM to Animation ranks language models writing three.js animations by human preference.
import { BASE_RAPIDATA_STATS, PRICE_PER_SAMPLE_STAT, rapidataBoard } from '../lib/boards/rapidata-rsc.ts';

export default rapidataBoard({
  benchmark: 'rapidata-llm-to-animation',
  url: 'https://www.benchmark.ai/llm-to-animation',
  benchmarkId: 'bmk_1ZOKoqdpCI2H2Y',
  minRows: 25,
  stats: { ...BASE_RAPIDATA_STATS, ...PRICE_PER_SAMPLE_STAT },
});
