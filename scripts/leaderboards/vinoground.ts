import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText, key } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-cn-tables.ts';

const benchmark = 'vinoground';
const feed = 'https://vinoground.github.io';
const references = ['Human Performance|All', 'Human Performance|32', 'Random Chance|—'];
const reviewedLabels = new Set([
  ...references, 'o3|32', 'GPT-4.1|32', 'o4-mini|32', 'Gemini-2.5-Pro|1fps', 'Gemini-2.5-Flash|1fps', 'o1|32',
  'InternVL3-78B|32', 'InternVL3-8B|32', 'Qwen2.5-VL-72B|32', 'Qwen2.5-VL-7B|32', 'InternVL2.5-78B|32',
  'InternVL2.5-8B|32', 'GPT-4o|32', 'Gemini-2.0-Thinking|32', 'Gemini-1.5-Pro|1fps', 'Claude 3.5 Sonnet|4',
  'Qwen2-VL-72B|32', 'Qwen2-VL-7B|4fps', 'LLaVA-Video-72B|64', 'LLaVA-Video-7B|64', 'LLaVA-OneVision-Qwen2-72B|32',
  'LLaVA-OneVision-Qwen2-7B|16', 'VideoLLaMA3|16', 'Apollo-7B|4', 'InternVideo2.5-8B|32', 'Aria|32',
  'InternLM-XC-2.5|32/1fps', 'VideoLLaMA2-72B|8', 'MiniCPM-2.6|16', 'LLaVA-NeXT-Video-34B|32',
  'LLaVA-NeXT-Video-7B|32', 'Video-LLaVA-7B|8', 'Phi-3.5-Vision|16', 'MA-LMM-Vicuna-7B|4', 'M3|6',
  'VTimeLLM|100', 'VideoCLIP|60', 'LanguageBind|8', 'ImageBind|20',
]);
const expected = 'd0a5158a01ea25faf5a580658476b5351ea424f1bfbf5eab1ad347d38c128260';

// The project table omits the paper's chain-of-thought and zero-frame controls.
// https://arxiv.org/html/2410.02763, main results table. Model, setting, group, text, video.
const paper: [string, string, number, number, number][] = [
  ['GPT-4o (snapshot unspecified)', '32 frames, CoT', 35, 59.2, 51],
  ['Gemini-1.5-Pro (snapshot unspecified)', '1fps frames, CoT', 12.4, 37, 27.6],
  ['InternLM-XC-2.5', '32/1fps frames, CoT', 9, 30.8, 28.4],
  ['LLaVA-NeXT-Video-7B', '32 frames, CoT', 6.8, 21.8, 26.2],
  ['LLaVA-NeXT-Video-34B', '32 frames, CoT', 5.2, 25.8, 22.2],
  ['GPT-4o (snapshot unspecified)', '0 frames', 2, 10, 24.6],
];

function percentage(raw: string): number {
  if (!/^\d{1,3}(?:\.\d+)?$/.test(raw) || Number(raw) > 100) {
    throw new Error(benchmark + ': invalid percentage ' + raw);
  }
  return Number(raw);
}

export default {
  benchmark,
  url: feed + '/#leaderboard',
  feed,
  terms: 'Public Vinoground leaderboard plus five chain-of-thought (CoT) runs and one zero-frame run from the original results table at https://arxiv.org/html/2410.02763.',
  headline: 'Group accuracy (%) requires correct text and video judgments. The board reports each model’s frame count or sampling rate.',
  stats: {
    text: { name: 'Text accuracy', unit: '%', better: 'higher' },
    video: { name: 'Video accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(feed, {}, 1))
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const parsed = tables(html);
    const board = parsed[0];
    const anchor = html.match(/<h2\b[^>]*\bid="leaderboard"[^>]*>[\s\S]*?<\/h2>/gi);
    if (anchor?.length !== 1 || text(anchor[0]) !== 'Leaderboard' || parsed.length !== 1
      || !/<h2\b[^>]*\bid="leaderboard"[^>]*>[\s\S]*?<\/h2>\s*<table\b[^>]*\bid="results"/i.test(html)
      || !html.includes('<title>Vinoground</title>') || !text(html).includes('1000 short and natural video-caption pairs')) {
      throw new Error(benchmark + ': unexpected leaderboard scope');
    }
    if (board[0]?.map(c => c.text).join('|') !== 'Model|Frames|Text Score (%)|Video Score (%)|Group Score (%)') {
      throw new Error(benchmark + ': unexpected columns');
    }
    const reviewed: string[] = [];
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    function append(model: string, setting: string, score: number, text: number, video: number) {
      const id = JSON.stringify([key(model), setting]);
      if (!key(model) || seen.has(id)) throw new Error(benchmark + ': missing or duplicate model and setting');
      if (score > Math.min(text, video)) throw new Error(benchmark + ': group score exceeds a component');
      seen.add(id);
      rows.push({ model, setting, score, metrics: { text, video } });
    }
    for (const cells of board.slice(1)) {
      if (cells.length !== 5 || cells.some(c => c.attrs.colspan || c.attrs.rowspan)) {
        throw new Error(benchmark + ': unexpected row');
      }
      const [name, frames, ...raw] = cells.map(c => c.text);
      const label = name + '|' + frames;
      const [caption, video, group] = raw.map(percentage);
      if (reviewedLabels.has(label)) reviewed.push(JSON.stringify([label, caption, video, group]));
      if (references.includes(label)) continue;
      if (!/^(?:[1-9]\d*|1fps|4fps|32\/1fps)$/.test(frames) || /^(?:human|chance|random|oracle|average)\b/i.test(name)
        || /[|()†‡*§¶⋆]/.test(name)) throw new Error(benchmark + ': unknown setting or reference row');
      // Keep the historical paper spelling, including the unspecified snapshot.
      const model = name === 'Gemini-1.5-Pro' ? 'Gemini-1.5-Pro (snapshot unspecified)' : guardSnapshot(name);
      append(model, frames + ' frames', group, caption, video);
    }
    // Permit new entries in any order. A revision to any reviewed row needs a fresh source check.
    if (createHash('sha256').update(reviewed.sort().join('\n')).digest('hex') !== expected) {
      throw new Error(benchmark + ': reviewed row missing or changed');
    }
    for (const record of paper) append(...record);
    return rows;
  },
} satisfies Leaderboard;
