// MME. The makers keep the leaderboards as markdown tables in the README of the Evaluation branch of
// BradyFU/Awesome-Multimodal-Large-Language-Models ("Leaderboards of Available Models"): Perception (the sum
// of ten subtask scores, out of 2000), Cognition (four subtasks, out of 800) and one table per subtask. The
// board has no combined total. Perception is its first board and the figure launch posts quote most often
// ("MME-P"), so it is the score, in the board's own points. Claims of the perception plus cognition sum or a
// normalized percentage do not line up with it. Cognition and subtask points remain separate metrics.
// Backbone labels disambiguate runs; LLaVA-1.6 explicitly names its 34B version. Medal emoji stand in for the top three ranks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { ghRaw, mdTables } from './big-bench-extra-hard.ts';
import { withOpenVlm } from '../lib/boards/openvlm.ts';

const REPO = 'BradyFU/Awesome-Multimodal-Large-Language-Models';
const FEED = ghRaw(REPO, 'README.md', 'Evaluation');

const board: Leaderboard = {
  benchmark: 'mme',
  parts: {
    Existence: { name: 'Existence', group: 'Task type' },
    Count: { name: 'Count', group: 'Task type' },
    Position: { name: 'Position', group: 'Task type' },
    Color: { name: 'Color', group: 'Task type' },
    Poster: { name: 'Poster', group: 'Task type' },
    Celebrity: { name: 'Celebrity', group: 'Task type' },
    Scene: { name: 'Scene', group: 'Task type' },
    Landmark: { name: 'Landmark', group: 'Task type' },
    Artwork: { name: 'Artwork', group: 'Task type' },
    OCR: { name: 'OCR', group: 'Task type' },
    Cognition: { name: 'Cognition', group: 'Task type' },
    'Commonsense Reasoning': { name: 'Commonsense reasoning', group: 'Task type' },
    'Numerical Calculation': { name: 'Numerical calculation', group: 'Task type' },
    'Text Translation': { name: 'Text translation', group: 'Task type' },
    'Code Reasoning': { name: 'Code reasoning', group: 'Task type' },
  },
  url: `https://github.com/${REPO}/tree/Evaluation`,
  feed: `${FEED} (Perception table, Score)`,
  terms: 'README tables in the Evaluation branch of the BradyFU/Awesome-Multimodal-Large-Language-Models GitHub repository, which states no license; scores are cited to the MME authors.',
  aliases: { 'LLaVA-1.6': 'llava-v1-6-34b' },
  async fetch() {
    const all = mdTables(await fetchText(FEED));
    const t = all.find((x) => x.heading === 'Perception');
    if (!t) throw new Error('MME Perception table not found');
    const iModel = t.head.indexOf('Model');
    const iScore = t.head.indexOf('Score');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows) {
      const score = Number(r[iScore]);
      if (!r[iModel] || !Number.isFinite(score)) continue;
      const version = r[t.head.indexOf('Version')];
      const metrics: Record<string, number> = {};
      for (const part of all) {
        if (part.heading === 'Perception' || !part.head.includes('Score')) continue;
        const match = part.rows.find(p => p[part.head.indexOf('Model')] === r[iModel] && p[part.head.indexOf('Version')] === version);
        const v = match?.[part.head.indexOf('Score')];
        if (v?.trim() && Number.isFinite(Number(v))) metrics[part.heading] = Number(v);
      }
      rows.push({ model: r[iModel], score, setting: version && version !== '-' ? `backbone ${version}` : undefined, metrics });
    }
    return rows;
  },
};
const MME_OPENVLM_PARTS = [
  ['Existence', 'Existence'], ['Count', 'Count'], ['Position', 'Position'], ['Color', 'Color'],
  ['Posters', 'Poster'], ['Celebrity', 'Celebrity'], ['Scene', 'Scene'], ['Landmark', 'Landmark'],
  ['Artwork', 'Artwork'], ['OCR', 'OCR'], ['Cognition', 'Cognition'],
  ['Commonsense Reasoning', 'Commonsense Reasoning'], ['Numerical Calculation', 'Numerical Calculation'],
  ['Text Translation', 'Text Translation'], ['Code Reasoning', 'Code Reasoning'],
] as const;

export default withOpenVlm(board, {
  label: 'MME (Perception)',
  pick: (e) => e.MME?.Perception,
  metricsOf: (e) => {
    const m: Record<string, number> = {};
    for (const [src, dst] of MME_OPENVLM_PARTS) {
      const v = e.MME?.[src];
      if (typeof v === 'number' && Number.isFinite(v)) m[dst] = v;
    }
    return m;
  },
});
