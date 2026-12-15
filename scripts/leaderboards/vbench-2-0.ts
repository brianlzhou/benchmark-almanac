// VBench-2.0: read the live Gradio dataframe identified by its five intrinsic-faithfulness categories.
// Total Score is already a percentage. Keep all category and dimension scores as metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { num } from '../lib/html.ts';
const FEED = 'https://vchitect-vbench-leaderboard.hf.space/config';
const board: Leaderboard = {
  benchmark: 'vbench-2-0', parts: {
  'Creativity Score': { name: 'Creativity', group: 'Dimension' },
  'Commonsense Score': { name: 'Commonsense', group: 'Dimension' },
  'Controllability Score': { name: 'Controllability', group: 'Dimension' },
  'Human Fidelity Score': { name: 'Human fidelity', group: 'Dimension' },
  'Physics Score': { name: 'Physics', group: 'Dimension' },
  'Human Anatomy': { name: 'Human anatomy', group: 'Dimension' },
  'Human Clothes': { name: 'Human clothes', group: 'Dimension' },
  'Human Identity': { name: 'Human identity', group: 'Dimension' },
  Composition: { name: 'Composition', group: 'Dimension' },
  Diversity: { name: 'Diversity', group: 'Dimension' },
  Mechanics: { name: 'Mechanics', group: 'Dimension' },
  Material: { name: 'Material', group: 'Dimension' },
  Thermotics: { name: 'Thermotics', group: 'Dimension' },
  'Multi-View Consistency': { name: 'Multiview consistency', group: 'Dimension' },
  'Dynamic Spatial Relationship': { name: 'Dynamic spatial relationship', group: 'Dimension' },
  'Dynamic Attribute': { name: 'Dynamic attribute', group: 'Dimension' },
  'Motion Order Understanding': { name: 'Motion order understanding', group: 'Dimension' },
  'Human Interaction': { name: 'Human interaction', group: 'Dimension' },
  'Complex Landscape': { name: 'Complex landscape', group: 'Dimension' },
  'Complex Plot': { name: 'Complex plot', group: 'Dimension' },
  'Camera Motion': { name: 'Camera motion', group: 'Dimension' },
  'Motion Rationality': { name: 'Motion rationality', group: 'Dimension' },
  'Instance Preservation': { name: 'Instance preservation', group: 'Dimension' },
}, url: 'https://huggingface.co/spaces/Vchitect/VBench_Leaderboard', feed: FEED,
  terms: 'Vchitect publishes these results through its public Hugging Face Space. Benchmark Almanac credits and links the source.',
  verified: 'VBench awards Gold, Silver or Bronze certification when its team evaluates the samples.',
  async fetch() {
    type Frame = { headers: string[]; data: unknown[][] };
    const d = await fetchJson<{ components: { type: string; props: { value?: Frame } }[] }>(FEED);
    const candidates = d.components.filter((c) =>
      c.type === 'dataframe' && c.props.value?.headers.includes('Human Fidelity Score'));
    const t = candidates[0]?.props.value;
    const prefix = ['Model (alphabetical order)', 'Certification', 'Sampled by', 'Evaluated by',
      'Accessibility', 'Date', 'Total Score'];
    const expected = [...prefix, ...Object.keys(board.parts!)];
    if (!t || candidates.length !== 1 || t.headers.length !== expected.length ||
        expected.some((h, i) => t.headers[i] !== h)) throw new Error('VBench-2.0 dataframe changed');

    const rows: LeaderboardRow[] = [];
    const tiers = new Map([['🥇 Gold', 'Gold'], ['🥈 Silver', 'Silver'], ['🥉 Bronze', 'Bronze']]);
    const percent = (cell: unknown): number => {
      const s = String(cell ?? '').trim();
      const value = num(s);
      if (!/^\d+(?:\.\d+)?%$/.test(s) || value === undefined || value > 100) {
        throw new Error('Invalid VBench-2.0 percentage');
      }
      return value;
    };
    for (const r of t.data) {
      if (r.length !== expected.length) throw new Error('Incomplete VBench-2.0 record');
      const model = String(r[0] ?? '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
      const evaluator = String(r[3] ?? '').trim();
      const date = String(r[5] ?? '').trim();
      if (!model || !evaluator || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date) throw new Error('Invalid VBench-2.0 entry');

      // VBench's tiers describe who sampled and evaluated the videos. A blank is no assertion.
      const badge = String(r[1] ?? '').trim();
      const tier = tiers.get(badge);
      if (badge && (!tier || evaluator !== 'VBench Team')) throw new Error('Unknown VBench certification');
      const metrics = Object.fromEntries(t.headers.slice(7).map((h, i) => [h, percent(r[i + 7])]));
      rows.push({
        model, score: percent(r[6]), date, metrics, submitter: evaluator,
        ...(tier ? { setting: 'VBench ' + tier, verified: true } : {}),
      });
    }
    if (!rows.length) throw new Error('VBench-2.0 scores missing');
    return rows;
  },
};
export default board;
