import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
import { value } from '../lib/boards/w50-project-tables.ts';
import paper from '../lib/boards/mmmg-paper.ts';

const feed = 'https://mmmgbench.github.io/';
const stages = ['preschool', 'primary', 'secondary', 'highSchool', 'undergraduate', 'phD'];
const header = ['Model', 'Resolution', 'Type', 'Preschool', 'Primary', 'Secondary', 'High', 'Undergrad', 'PhD', 'Avg'];
// The appendix uses longer names. Recaptioning with o3 is a distinct run.
const identifiers = new Map<string, [string, string?]>([
  ['FLUX.1-[dev] (recaption)', ['FLUX.1-dev', 'Recaptioning with o3']],
  ['FLUX.1-[dev]', ['FLUX.1-dev']],
  ['Infinity', ['Infinity-8B']],
  ['Ideogram', ['Ideogram V2']],
  ['GPT-4o', ['GPT-4o image generation (snapshot unspecified)']],
]);
const key = (r: Pick<LeaderboardRow, 'model' | 'harness'>) => JSON.stringify([r.model, r.harness]);
const board: Leaderboard = {
  benchmark: 'mmmg',
  url: feed + '#sortable-table',
  feed,
  terms: 'The authors publish the leaderboard on their project page. The supporting paper, arXiv:2506.10963, uses CC BY-SA 4.0.',
  headline: 'Avg is MMMG-Score × 100 across six education levels. The paper adds discipline scores and one minus graph edit distance for the original 20 runs.',
  aliases: { 'SDXL-1.0': 'sdxl' },
  harnesses: 'system',
  parts: paper.parts,
  stats: paper.stats,
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const blocks = [...html.matchAll(/<table\b[^>]*\bid="sortable-table"[^>]*>[\s\S]*?<\/table>/gi)];
    if (!html.includes('2506.10963') || !text(html).includes('leaderboard for MMMG-Score (×100)') || blocks.length !== 1) {
      throw new Error('MMMG edition or score scale changed');
    }
    const [head, ...rows] = tables(blocks[0][0])[0];
    if (head.map(c => c.text).join('|') !== header.join('|') || rows.length < 23) throw new Error('MMMG table changed');
    const appendix = new Map((await paper.fetch()).map(r => [key(r), r]));
    if (appendix.size !== 20) throw new Error('MMMG paper runs changed');
    const seen = new Set<string>();
    const results = rows.map(row => {
      const [name, resolution, type, ...scores] = row.map(c => c.text);
      if (!name || row.length !== header.length || !/^(?:[1-9]\d*|Auto\([1-9]\d*×[1-9]\d*\))$/.test(resolution)
          || !['MM', 'DM', 'AR'].includes(type)) throw new Error('Invalid MMMG row');
      const [model, harness] = identifiers.get(name) ?? [guardAmbiguousModel(name)];
      const id = key({ model, harness });
      if (seen.has(id)) throw new Error('Duplicate MMMG run: ' + name);
      seen.add(id);
      const prior = appendix.get(id);
      const score = value(scores[6]);
      const metrics = Object.fromEntries(stages.map((k, i) => [k, value(scores[i])]));
      if (/^\d+$/.test(resolution)) metrics.resolution = Number(resolution);
      // Several models tie on the headline. Check every common cell before attaching any paper-only metrics.
      if (prior) {
        if (prior.score !== score || prior.metrics?.resolution !== metrics.resolution
            || stages.some(k => prior.metrics?.[k] !== metrics[k])) {
          throw new Error('MMMG website and paper disagree for ' + name);
        }
        appendix.delete(id);
      }
      return { model, harness, score, setting: type + ', resolution ' + resolution, metrics: { ...prior?.metrics, ...metrics } };
    });
    if (appendix.size) throw new Error('Missing MMMG paper runs');
    return results;
  },
};
export default board;
