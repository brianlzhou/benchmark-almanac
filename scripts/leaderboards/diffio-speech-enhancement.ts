import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkRecordings, checkRelease, diffioRows, recordingGroups } from '../lib/boards/diffio.ts';

const page = 'https://diffio.ai/speech-enhancer-benchmark/';
// Read all three CSVs from the November 3 release. The website later changed a recording title.
const archive = 'https://huggingface.co/datasets/nathan-diffio/speech-enhancement-scores-59/raw/a88ef49c36b520ed6601682ae4409e5c9f2f96a7/';
const board: Leaderboard = {
  benchmark: 'diffio-speech-enhancement',
  url: page,
  feed: archive + 'summary_overall.csv',
  terms: 'Diffio AI publishes the results and summaries under CC BY 4.0. The recordings have separate terms.',
  headline: 'Mean gain in predicted speech quality over 59 unprocessed inputs. The archive gives more precision than the web table.',
  chart: {
    title: 'What does that quality cost?',
    x: { key: 'hourlyRate', label: 'Paid plan cost per audio hour', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'SCOREQ gain', unit: 'points', better: 'higher' },
    note: 'Diffio compares paid plans at five audio hours per month. Actual API charges can differ.',
  },
  parts: Object.fromEntries(Object.entries(recordingGroups).map(([id, [label, n]]) => [id, {
    name: label, group: 'Recording type', note: 'Mean SCOREQ gain on ' + n + (n === 1 ? ' clip.' : ' clips.'),
  }])),
  stats: {
    scoreq: { name: 'Predicted speech quality', unit: 'score', better: 'higher' },
    wordErrorRate: { name: 'Word error rate', unit: '%', better: 'lower', note: 'The recognizer used faster-whisper small.en.' },
    werLow: { name: 'Word error rate, lower 95% bound', unit: '%' },
    werHigh: { name: 'Word error rate, upper 95% bound', unit: '%' },
    voiceMatch: { name: 'Estimated speaker similarity', unit: 'score', better: 'higher' },
    voiceLow: { name: 'Speaker similarity, lower 95% bound', unit: 'score' },
    voiceHigh: { name: 'Speaker similarity, upper 95% bound', unit: 'score' },
    hourlyRate: { name: 'Paid plan cost per audio hour', unit: 'usd', better: 'lower', note: 'Assumes five hours of audio each month.' },
    werWins: { name: 'Fewer word errors than Pro', unit: 'count', better: 'higher' },
    werLosses: { name: 'More word errors than Pro', unit: 'count', better: 'lower' },
    werTies: { name: 'Same word error rate as Pro', unit: 'count' },
    qualityWins: { name: 'Higher predicted quality than Pro', unit: 'count', better: 'higher',
      note: 'Flash won 37 times before rounding. Diffio counts one of those wins as a tie in the rounded table.' },
    qualityLosses: { name: 'Lower predicted quality than Pro', unit: 'count', better: 'lower' },
    qualityTies: { name: 'Same predicted quality as Pro', unit: 'count' },
  },
  async fetch() {
    const [html, csv, overall, breakdown] = await Promise.all([
      fetchText(page), fetchText(archive + 'scores.csv'),
      fetchText(archive + 'summary_overall.csv'), fetchText(archive + 'summary_by_group.csv'),
    ]);
    checkRelease(csv, overall, breakdown);
    return diffioRows(html, overall, breakdown, checkRecordings(csv));
  },
};
export default board;
