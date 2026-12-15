// MBench evaluates long-term memory fidelity of video world models across entity, environment, and causal dimensions.
// Reads results.csv from the live backing Hugging Face dataset PeanutUp/membench_leaderboard_submission.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, isoDate } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/study-overflow/MBench_Leaderboard';
const FEED = 'https://huggingface.co/datasets/PeanutUp/membench_leaderboard_submission/raw/main/results.csv';

const PARTS: [string, string, string, string][] = [
  ['Entity Score', 'entityScore', 'Entity Score', 'Pillar'],
  ['Environment Score', 'environmentScore', 'Environment Score', 'Pillar'],
  ['Causal Score', 'causalScore', 'Causal Score', 'Pillar'],
  ['Object Geometry', 'objectGeometry', 'Object Geometry', 'Sub-dimension'],
  ['Object Texture', 'objectTexture', 'Object Texture', 'Sub-dimension'],
  ['Human Identity', 'humanIdentity', 'Human Identity', 'Sub-dimension'],
  ['Human Appearance', 'humanAppearance', 'Human Appearance', 'Sub-dimension'],
  ['Epipolar Geometry', 'epipolarGeometry', 'Epipolar Geometry', 'Sub-dimension'],
  ['Reprojection Consistency', 'reprojectionConsistency', 'Reprojection Consistency', 'Sub-dimension'],
  ['Lighting Consistency', 'lightingConsistency', 'Lighting Consistency', 'Sub-dimension'],
  ['Style Consistency', 'styleConsistency', 'Style Consistency', 'Sub-dimension'],
  ['State Progress', 'stateProgress', 'State Progress', 'Sub-dimension'],
  ['Physical Plausibility', 'physicalPlausibility', 'Physical Plausibility', 'Sub-dimension'],
  ['Text Interaction', 'textInteraction', 'Text Interaction', 'Sub-dimension'],
  ['Action Interaction', 'actionInteraction', 'Action Interaction', 'Sub-dimension'],
];

const board: Leaderboard = {
  benchmark: 'mbench-2026',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face leaderboard dataset, permitted for automated reading under Hugging Face robots.txt.',
  parts: Object.fromEntries(PARTS.map(([, key, name, group]) => [key, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const name = (r['Model Name'] ?? '').trim();
      const score = Number(r['Total M-Score']);
      if (!name || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      }
      const link = (r['Model Link'] ?? '').trim();
      rows.push({
        model: name,
        score,
        date: isoDate(r.Date),
        link: link.startsWith('http') ? link : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`MBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
