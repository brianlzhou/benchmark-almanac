import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkRate, literalRows, percent, publishedJSON, readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';

const site = 'https://raphoo.github.io/MEANDER/';
const feed = site + 'main.js?v=6';

// Section 4 specifies the frame exceptions. Table A2 labels some Qwen-VL models
// without the VL suffix. Use the full names from the project page.
const proprietary = new Set([
  'Gemini 4 Argon', 'Gemini 3.6 Flash', 'Gemini 3.5 Flash', 'Gemini 3.1 Flash Lite',
  'GPT-6-luna', 'GPT-5.6-luna', 'GPT-4.1 Mini', 'Claude Sonnet 5.5', 'Claude Haiku 5.5',
]);
const open = new Set([
  'Qwen 3.8 27B', 'Qwen3-VL-30B-A3B', 'Gemma4-26B-A4B', 'Qwen3-VL-8B', 'Qwen3-VL-4B',
  'Gemma4-12B', 'Gemma3-12B', 'Gemma3-4B', 'InternVL3-8B', 'Qwen2.5-VL-7B†',
]);

export function meanderRows(page: string, script: string): LeaderboardRow[] {
  requireText(page, ['src="main.js?v=6"', 'id="findings"', 'id="f1-chart"', 'Chance (25%)',
    'Full 12K benchmark, 12 frames per video.', '† degenerate: collapses onto one option letter on multi-video items.']);
  requireText(script, ['[name, proprietary?, App, Cam, E-E, RealCam, RealE-E, V2T-Cam, V2T-Ego, Overall] (full benchmark, %)',
    "label: 'Overall (11 categories)', color: C.ink, i: 9", 'v: m[sp.i]', "chance: 25, unit: '%'"]);
  const rows = literalRows(script, 'MODELS');
  requireField(rows.length === proprietary.size + open.size, 'MEANDER coverage');
  const seen = new Set<string>();
  return rows.map(line => {
    // Only quoted model names, a binary flag and eight published numbers are valid.
    const m = /^\['([A-Za-z0-9 .†-]+)', ([01]), ((?:[\d.]+, ){7}[\d.]+)\],$/.exec(line);
    requireField(m, 'MEANDER fields');
    const name = m[1], closed = m[2] === '1';
    requireField((closed ? proprietary : open).has(name) && !seen.has(name), 'MEANDER model');
    seen.add(name);
    const [appearance, camera, egoExo, realCamera, realEgoExo, textCamera, textEgo, score] =
      m[3].split(', ').map(raw => percent(publishedJSON(raw)));
    // Table A2 has 230 questions in each real category and 1,282 in each synthetic category.
    checkRate(realCamera, 230);
    checkRate(realEgoExo, 230);
    const setting = closed ? '12 frames · temperature zero'
      : /^(?:Gemma|InternVL)/.test(name) ? '12 frames · six for more than three videos' : '12 frames';
    return {
      model: name.replace(/†$/, ''), setting, score, open: !closed, preserveSourceNumbers: true,
      metrics: { appearance, camera, egoExo, realCamera, realEgoExo, textCamera, textEgo },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'meander-motion', url: site + '#findings', feed,
  terms: 'The authors publish model accuracies in the public script for their project page.',
  headline: 'Overall covers 11,998 questions across 11 categories without motion maps. The project page gives seven category scores. The authors flag repeated single-letter answers from Qwen2.5-VL-7B.',
  parts: {
    appearance: { name: 'Appearance', group: 'Synthetic video matching' },
    camera: { name: 'Camera', group: 'Synthetic video matching' },
    egoExo: { name: 'Ego-exo', group: 'Synthetic video matching' },
    realCamera: { name: 'Camera', group: 'Real video matching' },
    realEgoExo: { name: 'Ego-exo', group: 'Real video matching' },
    textCamera: { name: 'Camera', group: 'Video to text' },
    textEgo: { name: 'Ego', group: 'Video to text' },
  },
  async fetch() {
    const [page, script] = await readPublicFiles(site, feed);
    return meanderRows(page, script);
  },
};
export default board;
