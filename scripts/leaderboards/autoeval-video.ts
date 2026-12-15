// AutoEval-Video evaluates vision-language models on open-ended video question answering across nine skill dimensions.
// Reads file/result.csv directly from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot, stripMdLink } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/khhuiyh/AutoEval-Video_LeaderBoard';
const FEED = `${SPACE}/raw/main/file/result.csv`;

const PART_COLS: [string, string, string][] = [
  ['Dynamic Perception', 'dynamicPerception', 'Dynamic Perception'],
  ['State Transitions Perception', 'stateTransitions', 'State Transitions Perception'],
  ['Comparison Reasoning', 'comparisonReasoning', 'Comparison Reasoning'],
  ['Reasoning with External Knowledge', 'externalKnowledge', 'Reasoning with External Knowledge'],
  ['Explanatory Reasoning', 'explanatoryReasoning', 'Explanatory Reasoning'],
  ['Predictive Reasoning', 'predictiveReasoning', 'Predictive Reasoning'],
  ['Description', 'description', 'Description'],
  ['Counterfactual Reasoning', 'counterfactualReasoning', 'Counterfactual Reasoning'],
  ['Camera Movement Perception', 'cameraMovement', 'Camera Movement Perception'],
];

const board: Leaderboard = {
  benchmark: 'autoeval-video',
  url: SPACE,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space, and Hugging Face robots.txt permits reading public raw files.',
  parts: Object.fromEntries(PART_COLS.map(([, key, name]) => [key, { name, group: 'Skill dimension' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const { name, link } = stripMdLink(r.Model ?? '');
      const score = Number(r['Overall Acc.']);
      if (!name || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PART_COLS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      }
      rows.push({
        model: guardSnapshot(name),
        score,
        link,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`AutoEval-Video row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
