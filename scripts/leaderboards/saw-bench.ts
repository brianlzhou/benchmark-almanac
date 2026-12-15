import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText, key } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-cn-tables.ts';

const benchmark = 'saw-bench';
const feed = 'https://sawbench.github.io/';
const sections = ['Baselines', 'Proprietary Multimodal Foundation Models', 'Open-Source Multimodal Foundation Models'];
const stats = {
  selfLocalization: { name: 'Self-Localization', unit: '%' },
  relativeDirection: { name: 'Relative Direction', unit: '%' },
  routeShape: { name: 'Route Shape', unit: '%' },
  reverseRoutePlan: { name: 'Reverse Route Plan', unit: '%' },
  spatialMemory: { name: 'Spatial Memory', unit: '%' },
  spatialAffordance: { name: 'Spatial Affordance', unit: '%' },
};
const headers = ['Model', 'Overall', ...Object.values(stats).map(s => s.name)];
const reviewedLabels = [
  ['Human Level', 'Chance Level (Random)', 'Chance Level (Frequent)', 'Blind LLM (GPT-5.2)', 'Socratic Model (GPT-5.2)'],
  ['Gemini 3 Flash', 'Gemini 2.5 Pro', 'Gemini 3 Pro', 'GPT-5.2', 'Gemini 2.5 Flash', 'GPT-5 Mini'],
  [
    'Qwen4-35B-A3B (Thinking: high) †', 'Qwen4-35B-A3B (Thinking: off) †', 'Qwen3-VL 235B-A22B',
    'Qwen3.5-9B (Thinking: on) †', 'Qwen3-VL 32B', 'Qwen3-VL-8B-Thinking (Thinking: on)', 'Qwen3-VL 30B-A3B',
    'Qwen3.5-9B (Thinking: off) †', 'Qwen2.5-VL 32B', 'Qwen2.5-VL 72B', 'Qwen3-VL 8B', 'LLaVA OneVision 72B *',
    'InternVL3 8B *', 'LLaVA-Video 72B *', 'InternVL3 14B *', 'Qwen2.5-VL 7B', 'LLaVA-NeXT-Video 32B *',
    'LLaVA-Video 7B *', 'InternVL2 40B ‡', 'InternVL2 8B *', 'LLaVA OneVision 7B *', 'InternVL3 38B ‡',
  ],
];
const expected = 'fba6158c85a4d836a0517f82bc3db8dc444cd786c7deb72536abb180267dc85b';

function percentage(raw: string): number {
  if (!/^\d{1,3}(?:\.\d+)?$/.test(raw) || Number(raw) > 100) {
    throw new Error(benchmark + ': invalid percentage ' + raw);
  }
  return Number(raw);
}

export default {
  benchmark,
  url: feed + '#leaderboard',
  feed,
  terms: 'Public SAW-Bench results. The authors mark new evaluations with † and credit Table 2 of the ICML 2026 paper (PMLR v306) at https://proceedings.mlr.press/v306/li26bb.html.',
  headline: 'Overall accuracy (%) on 2,071 questions across six situated awareness categories. The authors sample at 2 fps except for fixed samples of 32 frames (*) or 8 frames (‡) on their board.',
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(feed, {}, 1))
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const parsed = tables(html);
    const board = parsed[0];
    const section = html.match(/<section\b[^>]*\bid="leaderboard"[^>]*>[\s\S]*?<\/section>/gi);
    const notes = text(section?.[0] ?? '');
    if (section?.length !== 1 || parsed.length !== 1 || !section[0].includes('<table class="lb">')
      || !text(html).includes('SAW-Bench') || !text(html).includes('786 egocentric videos and 2,071 questions')
      || !notes.includes('Scores are accuracy percentages.') || !notes.includes('all models process videos at 2 fps.')
      || !notes.includes('† New evaluations; all other results are from the paper.')
      || !notes.includes('* Models do not support fps-based sampling and process a fixed 32 frames per video.')
      || !notes.includes('‡ 8 frames per video due to compute limits.')) {
      throw new Error(benchmark + ': unexpected leaderboard scope or sampling rules');
    }
    if (board[0]?.map(c => c.text).join('|') !== headers.join('|')
      || board[0].some((c, i) => c.attrs['data-col'] !== String(i))) {
      throw new Error(benchmark + ': unexpected columns');
    }
    const reviewed: string[] = [];
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let group = -1;
    for (const cells of board.slice(1)) {
      const name = cells[0]?.text;
      if (cells.length === 1 && cells[0].attrs.colspan === '8' && name === sections[group + 1]) {
        group++;
        continue;
      }
      if (group < 0 || !name || cells.length !== 8 || cells.some(c => c.attrs.colspan || c.attrs.rowspan)) {
        throw new Error(benchmark + ': unexpected section or row');
      }
      const values = cells.slice(1).map(c => percentage(c.text));
      if (reviewedLabels[group].includes(name)) reviewed.push(JSON.stringify([sections[group] + '|' + name, ...values]));
      if (group === 0 && reviewedLabels[0].includes(name)) continue;
      if (group === 0 || /^(?:human|chance|blind llm|socratic model|random|oracle|average)\b/i.test(name)) {
        throw new Error(benchmark + ': unknown reference row');
      }
      // A dagger dates a new evaluation. Stars and double daggers refer to fixed frame sampling.
      const label = name.replace(/ [†*‡]$/, '');
      const effort = label.match(/ \(Thinking: (high|on|off)\)$/);
      const raw = effort ? label.slice(0, -effort[0].length) : label;
      if (/[\(\)†‡*§¶⋆]/.test(raw)) throw new Error(benchmark + ': unknown setting or marker');
      const model = guardSnapshot(raw);
      const setting = effort ? 'thinking ' + effort[1] : undefined;
      const id = JSON.stringify([key(model), setting]);
      if (!key(model) || seen.has(id)) throw new Error(benchmark + ': missing or duplicate model and setting');
      seen.add(id);
      const metrics = Object.fromEntries(Object.keys(stats).map((k, i) => [k, values[i + 1]]));
      rows.push({ model, ...(setting ? { setting } : {}), score: values[0], metrics });
    }
    // Permit new entries in any order. A revision to any reviewed row needs a fresh source check.
    if (createHash('sha256').update(reviewed.sort().join('\n')).digest('hex') !== expected) {
      throw new Error(benchmark + ': reviewed row missing or changed');
    }
    return rows;
  },
} satisfies Leaderboard;
