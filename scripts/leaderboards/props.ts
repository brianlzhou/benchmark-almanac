import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { checkRate, percent, publishedJSON, readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';

const page = 'https://haoxiangzhao12138.github.io/PROPS/#leaderboard';
const repository = 'haoxiangzhao12138/PROPS/';
const feed = 'https://raw.githubusercontent.com/' + repository + 'main/leaderboard/README.md';
const source = 'https://github.com/' + repository + 'blob/main/leaderboard/README.md';

const full = 'Full benchmark (2,257 pairs, open systems)';
const phase = 'Phase A (600 pairs, every system)';
const header = '| System | Overall | Recall | Resist | Reuse | Start | Mid | Far | Stale | Intercut | Lookalike | Own | Replaced | Follow | Exec |';
const reference = 'Reference', agents = 'Agents (open planner + editor)', trained = 'Fine-tuned on PROPS-Train';
const groups = new Map<string, string[]>([
  [reference, ['Ground-truth frames', 'Copy frame 0', 'Copy previous frame']],
  ['Unified multimodal models', ['SenseNova-U1.5', 'Emu3.5', 'BAGEL', 'HiDream-O1', 'LLaDA2-Uni', 'OmniGen2', 'Lumina-DiMOO', 'Janus-Pro', 'Show-o2']],
  ['Image generators and editors', ['FLUX.3-klein', 'FLUX.2-klein', 'VINCIE', 'Qwen-Image-2.1', 'FLUX.2-dev', 'FireRed-Edit', 'Qwen-Image-Edit', 'FLUX.1-Kontext']],
  [agents, ['Qwen3.8 + Qwen-Image-Edit', 'Qwen3.8 + Qwen-Image-2.1']],
  ['Keyframe-conditioned video models', ['LTX-2.5', 'Wan-VACE', 'StoryMem', 'HunyuanVideo-I2V', 'Wan-TI2V', 'Wan-I2V']],
  [trained, ['SenseNova-U1.5 + PROPS-Train', 'BAGEL + PROPS-Train', 'Qwen-Image-2.1 + PROPS-Train (LoRA)', 'Qwen-Image-Edit + PROPS-Train (LoRA)']],
]);
const phaseGroups = new Map([...groups,
  ['Closed image generators', ['Nano Banana 2', 'Seedream 5', 'Nano Banana Pro']] as const,
  ['Agents with a closed planner or editor', [
    'GPT-5.6 + GPT Image 2.5', 'Qwen3.8-Max + Qwen-Image-Edit', 'Gemini-3.1-Pro + Qwen-Image-Edit',
    'Kimi-K3 + Qwen-Image-Edit', 'GPT-5.6 + Qwen-Image-Edit', 'Gemini-3.1-Pro + Qwen-Image-2.1',
    'Kimi-K3 (no images) + Qwen-Image-Edit', 'Qwen3.8 + GPT Image 2.5',
  ]] as const,
  ['Agents with a smaller open planner or another open editor', [
    'Qwen3.8 + FLUX.3-klein', 'Qwen3.5-9B + FLUX.3-klein', 'Qwen3.5-9B + Qwen-Image-Edit',
    'Qwen3.5-9B + FLUX.3-klein, no upsampler',
  ]] as const,
]);

// The project uses shorthand. Table 9 identifies the checkpoints, including the
// 2511 editor and the 9B FLUX.2 variant. Fine-tunes keep their own complete names.
const aliases = {
  BAGEL: 'bagel-7b-mot', 'HiDream-O1': 'hidream-o1-image', 'Janus-Pro': 'janus-pro-7b',
  'FLUX.3-klein': 'flux-3-image-klein', 'FLUX.2-klein': 'flux-2-klein-9b',
  'Qwen-Image-Edit': 'qwen-image-edit-2511', 'FLUX.1-Kontext': 'flux-1-kontext-dev',
  'Wan-TI2V': 'wan2-2-ti2v-5b', 'Wan-I2V': 'wan2-2-i2v-a14b',
};
function entry(label: string, family: string) {
  if (family === agents) {
    const editor = label.slice('Qwen3.8 + '.length);
    return { model: editor, models: ['Qwen3.8-27B', editor], setting: family };
  }
  if (label === 'LTX-2.5') return { model: 'LTX-2.5 (22B dev + distilled LoRA + 2× upscaler)' };
  return { model: label };
}

interface Result {
  label: string;
  family: string;
  score: number;
  low: number;
  high: number;
  metrics: Record<string, number>;
}
function readSection(body: string, title: string, expected: ReadonlyMap<string, readonly string[]>): Result[] {
  const [heading, columns, separator, ...lines] = body.trim().split(/\r?\n/).filter(Boolean);
  requireField(heading === title && columns === header && separator === '|---|' + '---:|'.repeat(14), 'PROPS scope');
  const families = new Set<string>(), names = new Set<string>();
  let family = '';
  const out: Result[] = [];
  for (const line of lines) {
    const [label, ...cells] = line.slice(1, -1).split('|').map(s => s.trim());
    requireField(line.startsWith('|') && line.endsWith('|') && cells.length === 14, 'PROPS columns');
    if (/^\*[^*]+\*$/.test(label)) {
      family = label.slice(1, -1);
      requireField(expected.has(family) && !families.has(family) && cells.every(c => !c), 'PROPS family');
      families.add(family);
      continue;
    }
    requireField(expected.get(family)?.includes(label) && !names.has(label), 'PROPS system');
    names.add(label);
    const m = /^([\d.]+) <sub>\[([\d.]+), ([\d.]+)\]<\/sub>$/.exec(cells[0]);
    requireField(m && cells.slice(1).every(s => /^[\d.]+$/.test(s)), 'PROPS values');
    const [score, low, high, recall, resist, reuse, start, mid, far, stale, intercut, lookalike, own, replaced, follow, exec] =
      [...m.slice(1), ...cells.slice(1)].map(raw => percent(publishedJSON(raw)));
    requireField(low <= score && score <= high, 'PROPS interval');
    // The leaderboard gives the eight full-test counts. Table 17 gives 75 per Phase A subtype.
    const counts = title === full ? [623, 225, 221, 187, 187, 205, 187, 422] : Array(8).fill(75);
    [start, mid, far, stale, intercut, lookalike, own, replaced].forEach((rate, i) => checkRate(rate, counts[i]));
    if (label === 'Ground-truth frames') requireField(score === 100 && low === 100, 'PROPS scale');
    out.push({ label, family, score, low, high, metrics: { recall, resist, reuse, start, mid, far, stale, intercut, lookalike, own, replaced, follow, exec } });
  }
  requireField(names.size === [...expected.values()].flat().length, 'PROPS coverage');
  return out;
}

// The board stores intervals with positive width. The tables also retain the
// printed [0, 0] bounds, references and the separate 600-pair comparison.
function intervals(data: Result[], retrieved: string, phaseA: boolean): MeasureTable {
  return {
    key: phaseA ? 'phase-a-intervals' : 'full-intervals',
    title: phaseA ? 'Phase A · board intervals and diagnostics' : 'Full test · board intervals and diagnostics',
    source, locator: phaseA ? phase : full, retrieved,
    condition: phaseA ? 'The authors compare systems on 600 pairs, with 75 pairs per subtype.' :
      'The authors evaluate open systems on 2,257 pairs. Three rows give reference values.',
    note: 'The authors bootstrap source videos for the 95% interval. Follow and Exec measure individual sides. Some diagnostic values differ from the paper.',
    columns: [
      { name: 'Overall', definition: 'The published mean of Recall, Resist and Reuse.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Lower bound', definition: 'Lower bound of the 95% interval for Overall.', unit: '%', better: null, kind: 'stat' },
      { name: 'Upper bound', definition: 'Upper bound of the 95% interval for Overall.', unit: '%', better: null, kind: 'stat' },
      { name: 'Follow', definition: 'Share of sides where the output shows the correct appearance.', unit: '%', better: null, kind: 'stat' },
      { name: 'Exec', definition: 'Share of sides where the output carries out the request.', unit: '%', better: null, kind: 'stat' },
    ],
    rows: data.map(r => ({ label: r.label, setting: r.family, values: [r.score, r.low, r.high, r.metrics.follow, r.metrics.exec] })),
  };
}

export function propsSnapshot(text: string, retrieved: string) {
  const chunks = text.split(/^## /m);
  requireField(chunks.length === 3, 'PROPS sections');
  requireText(chunks[0], ['Pass rates of pairs in %', 'Overall is the mean of the three groups',
    '95% interval from a bootstrap over source-video clusters', 'Follow and Exec are diagnostic rates over sides.']);
  const systems = readSection(chunks[1], full, groups);
  const phaseA = readSection(chunks[2], phase, phaseGroups);
  const rows: LeaderboardRow[] = systems.filter(r => r.family !== reference).map(r => ({
    ...entry(r.label, r.family), score: r.score, low: r.low, high: r.high, metrics: r.metrics,
    open: true, preserveSourceNumbers: true,
  }));
  return { rows, tables: { props: [intervals(systems, retrieved, false), intervals(phaseA, retrieved, true)] } };
}

const board: Leaderboard = {
  benchmark: 'props', url: page, feed, aliases,
  terms: 'The authors publish both leaderboard tables in their public repository.',
  headline: 'The full test covers 2,257 pairs. Both images must preserve the prop and carry out the request. Overall gives equal weight to Recall, Resist and Reuse. Phase A covers 600 of those pairs.',
  parts: {
    recall: { name: 'Recall', group: 'Requirement' }, resist: { name: 'Resist', group: 'Requirement' },
    reuse: { name: 'Reuse', group: 'Requirement' },
    start: { name: 'Start', group: 'Recall' }, mid: { name: 'Mid', group: 'Recall' }, far: { name: 'Far', group: 'Recall' },
    stale: { name: 'Stale', group: 'Resist' }, intercut: { name: 'Intercut', group: 'Resist' }, lookalike: { name: 'Lookalike', group: 'Resist' },
    own: { name: 'Own', group: 'Reuse' }, replaced: { name: 'Replaced', group: 'Reuse' },
  },
  stats: {
    follow: { name: 'Follow', unit: '%', note: 'Sides that show the correct appearance.' },
    exec: { name: 'Exec', unit: '%', note: 'Sides that carry out the request.' },
  },
  async fetchWithTables(_, retrieved) {
    const [text] = await readPublicFiles(feed);
    return propsSnapshot(text, retrieved);
  },
  async fetch() {
    const [text] = await readPublicFiles(feed);
    return propsSnapshot(text, new Date().toISOString().slice(0, 10)).rows;
  },
};
export default board;
