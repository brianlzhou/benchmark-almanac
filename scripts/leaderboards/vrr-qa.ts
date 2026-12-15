// VRR-QA tests implicit visual relational reasoning across 1,000 video clips and 9 reasoning categories.
// Reads Table 3 (16 VideoQA models evaluated with 16 input frames) from the official CVPR 2026 Highlight paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Swetha_VRR-QA_Visual_Relational_Reasoning_in_Videos_Beyond_Explicit_Cues_CVPR_2026_paper.pdf';
const FEED = URL;

const CATEGORIES: [string, string][] = [
  ['lateralSpatial', 'Lateral spatial reasoning'],
  ['verticalSpatial', 'Vertical spatial reasoning'],
  ['relativeDepth', 'Relative depth and proximity'],
  ['viewpoint', 'Viewpoint and visibility'],
  ['motion', 'Motion and trajectory dynamics'],
  ['causal', 'Causal and motivational reasoning'],
  ['counting', 'Inferred counting'],
  ['physical', 'Physical and environmental context'],
  ['social', 'Social interaction and relationships'],
];

const OPEN_7B_MAP: Record<string, string> = {
  'LLaVA-Next-Video': 'LLaVA-NeXT-Video-7B',
  'LLaVA-OneVision': 'LLaVA-OneVision-7B',
  'LLaVA-Video': 'LLaVA-Video-7B',
  'Gemma 3': 'Gemma 3 4B',
  'InternVL 3': 'InternVL3-8B',
  'Qwen2-VL': 'Qwen2-VL-7B',
  'Qwen2.5-VL': 'Qwen2.5-VL-7B',
};

const board: Leaderboard = {
  benchmark: 'vrr-qa',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'The VRR-QA authors publish the CVPR 2026 paper publicly on CVF Open Access.',
  aliases: {
    'GPT O3': 'o3',
    'GPT 4.1': 'gpt-4-1',
    'GPT 5.2': 'gpt-5-2',
    'Claude 4 Sonnet': 'claude-sonnet-4',
    'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
  },
  parts: Object.fromEntries(CATEGORIES.map(([k, name]) => [k, { name, group: 'Category' }])),
  stats: {
    macroAvg: { name: 'Macro average accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const start = text.indexOf('Table 3. Results on VRR-QA with 16 input frames.');
    if (start < 0) throw new Error('Missing VRR-QA Table 3');
    const end = text.indexOf('Overall Performance', start);
    if (end < 0) throw new Error('Missing end of VRR-QA Table 3');
    const block = text.slice(start, end);

    const rows: LeaderboardRow[] = [];
    let isOpen = false;
    for (const rawLine of block.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^Open-Weight Models/i.test(line)) {
        isOpen = true;
        continue;
      }
      if (/^Proprietary Models/i.test(line)) {
        isOpen = false;
        continue;
      }
      if (/^Human Baseline/i.test(line)) continue;

      const m = line.match(
        /^(.+?)\s*(?:\[\d+\])?\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/,
      );
      if (!m) continue;
      let rawName = m[1].replace(/\s*\[\d+\]\s*$/, '').trim();
      const thinking = rawName.endsWith('+');
      if (thinking) rawName = rawName.slice(0, -1).trim();

      let model = rawName;
      if (isOpen) {
        // Keep exact table label for open-weight 7B-scale entries; avoid guessing Gemma 3 exact size.
        model = rawName === 'Gemma 3' ? 'Gemma 3 (7B-scale)' : (OPEN_7B_MAP[rawName] ?? rawName);
      } else if (rawName === 'Gemini 2.5 Flash') {
        // Paper does not pin a preview or GA snapshot date for Gemini 2.5 Flash.
        model = 'Gemini 2.5 Flash (snapshot unspecified)';
      }

      const nums = m.slice(2, 13).map(Number);
      if (nums.some((v) => !Number.isFinite(v))) throw new Error(`Invalid VRR-QA numbers for ${rawName}`);
      const metrics: Record<string, number> = { macroAvg: nums[10] };
      CATEGORIES.forEach(([k], i) => {
        metrics[k] = nums[i];
      });
      rows.push({
        model,
        score: nums[9],
        open: isOpen,
        setting: thinking ? '16 frames, thinking' : '16 frames',
        metrics,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
