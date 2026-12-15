// SVBench evaluates LVLMs on streaming video understanding across multi-turn dialogue and streaming modes.
// The official Hugging Face Space (yzy666/SVBench) stores its results table in svbench.csv and ranks models
// by Average, the plain mean of Dialogue_OS and Streaming_OS (0 to 100).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://huggingface.co/spaces/yzy666/SVBench';
const FEED = 'https://huggingface.co/spaces/yzy666/SVBench/resolve/main/svbench.csv';

const PARTS = {
  dialogueOS: { field: 'Dialogue_OS', name: 'Dialogue overall', group: 'Mode' },
  streamingOS: { field: 'Streaming_OS', name: 'Streaming overall', group: 'Mode' },
  dialogueSA: { field: 'Dialogue_SA', name: 'Dialogue semantic accuracy', group: 'Dialogue' },
  dialogueCC: { field: 'Dialogue_CC', name: 'Dialogue contextual coherence', group: 'Dialogue' },
  dialogueLC: { field: 'Dialogue_LC', name: 'Dialogue logical consistency', group: 'Dialogue' },
  dialogueTU: { field: 'Dialogue_TU', name: 'Dialogue temporal understanding', group: 'Dialogue' },
  dialogueIC: { field: 'Dialogue_IC', name: 'Dialogue informational completeness', group: 'Dialogue' },
  streamingSA: { field: 'Streaming_SA', name: 'Streaming semantic accuracy', group: 'Streaming' },
  streamingCC: { field: 'Streaming_CC', name: 'Streaming contextual coherence', group: 'Streaming' },
  streamingLC: { field: 'Streaming_LC', name: 'Streaming logical consistency', group: 'Streaming' },
  streamingTU: { field: 'Streaming_TU', name: 'Streaming temporal understanding', group: 'Streaming' },
  streamingIC: { field: 'Streaming_IC', name: 'Streaming informational completeness', group: 'Streaming' },
} as const;

const board: Leaderboard = {
  benchmark: 'svbench',
  url: URL,
  feed: FEED,
  terms: 'Public svbench.csv published in the yzy666/SVBench Hugging Face Space under Apache-2.0.',
  parts: Object.fromEntries(Object.entries(PARTS).map(([k, { name, group }]) => [k, { name, group }])),
  aliases: {
    'Video-LLaVA': 'video-llava-7b',
    InternVL2: 'internvl2-8b',
    'InternVL2.5': 'internvl2-5-8b',
    'InternLM-XC2.5': 'internlm-xcomposer2-5-7b',
    'Qwen2-VL': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const table = parseCsv(await fetchText(FEED));
    if (!table.length || !('Model' in table[0]) || !('Average' in table[0])) throw new Error('SVBench CSV columns changed');
    const rows: LeaderboardRow[] = [];
    for (const r of table) {
      let model = (r.Model ?? '').trim();
      const score = Number(r.Average);
      if (!model || !Number.isFinite(score)) continue;
      // Undated GPT-4V, GPT-4o and Gemini 1.5 Pro snapshots remain unlisted rather than inheriting a later release.
      if (/^(?:gpt[- ]?4v|gpt[- ]?4o|gemini[- ]?1[.]5[- ]?pro)$/i.test(model)) model += ' (snapshot unspecified)';
      const sizeMatch = (r.Size ?? '').match(/^(\d+(?:\.\d+)?)B$/i);
      const params = sizeMatch ? Number(sizeMatch[1]) : undefined;
      const fps = (r['F/FPS'] ?? '').trim();
      const setting = fps && fps !== '-' ? (/fps$/i.test(fps) ? fps : `${fps} frames`) : undefined;
      const metrics: Record<string, number> = {};
      for (const [k, { field }] of Object.entries(PARTS)) {
        const v = Number(r[field]);
        if (Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(params ? { params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 15);
  },
};

export default board;
