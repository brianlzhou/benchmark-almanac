// ExtractBench Pro ranks by percent perfect documents across all challenges.
// Challenge scores remain metrics, with pipeline, reasoning effort and USD per page preserved.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { proStats, reviewedProRows } from '../lib/boards/extractbench-csv.ts';
const FEED = "https://raw.githubusercontent.com/run-llama/ExtractBench/main/leaderboard-pro.csv";
const board: Leaderboard = {
  benchmark: "extractbench-pro", parts: {
  interpretation_rules: { name: 'Interpretation rules', group: 'Category' },
  custom_terminology: { name: 'Custom terminology', group: 'Category' },
  conditional_aggregation: { name: 'Conditional aggregation', group: 'Category' },
  relational_diagrams: { name: 'Relational diagrams', group: 'Category' },
  charts_and_maps: { name: 'Charts and maps', group: 'Category' },
  long_single_pages: { name: 'Long single pages', group: 'Category' },
}, url: "https://github.com/run-llama/ExtractBench", feed: FEED,
  terms: "Public official results, subject to the source repository license and host terms.",
  headline: 'The score is the percentage of perfect documents at 30 minutes across all six challenges. The 3-hour results use a separate deadline.',
  headlineFromFeed: true,
  exactMetrics: ['Confidence_AUGRC', 'Confidence_AUGRC_3h', 'Latency_S_Per_Doc', 'Cost_Per_Page'],
  aliases: { 'Gemini CLI (Gemini 4 Argon Medium)': 'gemini-4-argon' },
  async fetch() {
    const rows = reviewedProRows(await fetchText(FEED), parseCsv);
    // Reject a stale feed even when it passes all pre-withdrawal history checks.
    if (rows.some(r => r.harness === 'pi_extract_hy4_vision_evidence' || r.model === 'Pi (Tencent Hy4)'))
      throw new Error('ExtractBench: publisher withdrew Pi from the live ranking');
    if (!['flash', 'nano'].every(size => rows.some(r =>
      r.harness === 'mistral_5_' + size + '_extract_oneshot_structured_output_file' && r.setting === 'high')))
      throw new Error('ExtractBench: missing Mistral 5 Pro results');
    if (!rows.some(r => r.model === 'CodeBuddy Code (Tencent Hy4)' && r.harness === 'codebuddy_extract_hy4_evidence' &&
        r.setting === 'default')) throw new Error('ExtractBench: missing CodeBuddy Hy4 Pro results');
    board.stats = proStats;
    return rows;
  },
};
// Undated family names do not identify a release. Keep these as unlisted source entries.
const fetchRows = board.fetch;
board.fetch = async () => (await fetchRows()).map(r => ({...r,
  model: !r.date && /^(?:gpt[- ]?4o|gpt[- ]?4|gpt[- ]?3\.5(?:[- ]turbo)?|gemini[- ]?(?:1\.5[- ](?:pro|flash)|2\.5[- ](?:pro|flash)|2\.0[- ]flash)|claude[- ]?3\.5[- ]?sonnet|deepseek[- ]v3)$/i.test(r.model) ? `${r.model} (snapshot unspecified)` : r.model,
}));
export default board;

