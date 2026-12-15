import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.22989';

const KEYS = [
  'single',
  'add',
  'background',
  'color',
  'hair',
  'makeup',
  'material',
  'pose',
  'replace',
  'style',
  'text',
  'tone',
] as const;

export default {
  benchmark: 'multibanana',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiBanana (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    single: { name: 'Single', group: 'Task Categories', unit: 'score', better: 'higher' },
    add: { name: 'Add', group: 'Task Categories', unit: 'score', better: 'higher' },
    background: { name: 'Background', group: 'Task Categories', unit: 'score', better: 'higher' },
    color: { name: 'Color', group: 'Task Categories', unit: 'score', better: 'higher' },
    hair: { name: 'Hair', group: 'Task Categories', unit: 'score', better: 'higher' },
    makeup: { name: 'Makeup', group: 'Task Categories', unit: 'score', better: 'higher' },
    material: { name: 'Material', group: 'Task Categories', unit: 'score', better: 'higher' },
    pose: { name: 'Pose', group: 'Task Categories', unit: 'score', better: 'higher' },
    replace: { name: 'Replace', group: 'Task Categories', unit: 'score', better: 'higher' },
    style: { name: 'Style', group: 'Task Categories', unit: 'score', better: 'higher' },
    text: { name: 'Text', group: 'Task Categories', unit: 'score', better: 'higher' },
    tone: { name: 'Tone', group: 'Task Categories', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean VLM-judge quality score (0-to-10 scale) averaged across all 12 reference-based image editing categories in Table 3 of the MultiBanana paper (arXiv:2511.22989), with each category in parts. Higher is better.',
  aliases: {
    'Qwen-Image-Edit-2509': 'qwen-image-edit-2509',
    'Nano Banana': 'gemini-2-5-flash-image-preview-nano-banana',
    'GPT-image-1': 'gpt-image-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.length >= 6 &&
        tbl.rows[0].some((c) => /Makeup/i.test(c)) &&
        tbl.rows.some((r) => /GPT-image-1/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('multibanana: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const model = cleanLtxCell(r[0] ?? '');
      const vals = r.slice(1, 13).map(firstNum);
      if (!model || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      KEYS.forEach((k, i) => {
        metrics[k] = nums[i];
      });
      rows.push({
        model,
        score: round(nums.reduce((a, b) => a + b, 0) / nums.length, 2),
        metrics,
      });
    }
    if (rows.length !== 5) throw new Error(`multibanana: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
