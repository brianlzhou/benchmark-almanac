// The site embeds plain objects and computes ranking_score in its renderer.
// Parse only quoted strings and decimal numbers, without evaluating the script.
import type { BoardPart, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://vision-cair.github.io/Infinibench/leaderboard.html';
const skills = {
  global_appearance: 'Global appearance', scene_transitions: 'Scene transitions',
  character_actions: 'Character actions', chronological: 'Chronological order',
  summarization: 'Summarization', deep_context: 'Deep context', spoiler: 'Spoiler', linking_events: 'Linking events',
};
const parts: Record<string, BoardPart> = {
  grounding: { name: 'Grounding accuracy', group: 'Skill family', unit: '%' },
  reasoning: { name: 'Reasoning score', group: 'Skill family', unit: 'score', note: 'The reasoning scale runs from 0 to 10.' },
};
Object.entries(skills).forEach(([key, name], i) => {
  parts[key] = { name, group: i < 4 ? 'Grounding' : 'Reasoning', unit: i < 4 ? '%' : 'score' };
});

const board: Leaderboard = {
  benchmark: 'infinibench-video', url, feed: url, parts,
  terms: 'The InfiniBench team publishes its model scores in the public leaderboard HTML on GitHub Pages. No crawl restrictions apply to this page.',
  headline: 'The board averages grounding accuracy and reasoning performance, converting the latter from 10 points to a percentage.',
  async fetch() {
    const html = await fetchText(url);
    const source = html.match(/const modelData\s*=\s*\[([\s\S]*?)\];/)?.[1];
    if (!source || !html.includes('ranking_score = (0.5 * (avg_acc / 100) + 0.5 * (avg_score / 10)) * 100;')) {
      throw new Error('InfiniBench: data or ranking formula changed');
    }
    const rows = [];
    for (const [record] of source.matchAll(/\{[^{}]+\}/g)) {
      if (/isBaseline:\s*true/.test(record)) continue;
      const model = record.match(/\bmodel:\s*"([^"]+)"/)?.[1];
      const setting = record.match(/\bframerate:\s*"([^"]+)"/)?.[1];
      if (!model || !setting) throw new Error('InfiniBench: missing name or frame rate');
      const cells = Object.entries(skills).map(([key], i) => {
        const value = record.match(new RegExp('\\b' + key + ':\\s*(\\d+(?:\\.\\d+)?)(?=\\s*[,}])'))?.[1];
        if (!value || +value > (i < 4 ? 100 : 10)) throw new Error('InfiniBench: missing or invalid ' + key);
        return [key, +value] as const;
      });
      const mean = (i: number) => cells.slice(i, i + 4).reduce((sum, [, v]) => sum + v, 0) / 4;
      const grounding = mean(0);
      const reasoning = mean(4);
      rows.push({ model: guardW4Snapshot(model), setting, score: (grounding + reasoning * 10) / 2,
        metrics: { ...Object.fromEntries(cells), grounding, reasoning } });
    }
    return verifyRows(rows, 13, 'InfiniBench');
  },
};
export default board;
