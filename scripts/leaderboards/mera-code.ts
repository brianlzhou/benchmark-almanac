// MERA Code evaluates Russian and multilingual code generation across 11 executable programming tasks.
// Reads the embedded tasks and submits JSON from mera.a-ai.ru/en/code/leaderboard (converting 0-1 pass rates to %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://mera.a-ai.ru/en/code/leaderboard';

interface MeraCodeSubmit {
  name: string;
  team_name?: string;
  size?: string;
  score: number;
  private_score?: number;
  is_human?: boolean;
  measurement_method?: string;
  measurement_type?: string[];
  used_multi_turn?: boolean;
  used_system_prompt?: boolean;
  used_chat_template?: boolean;
  tasks?: Record<string, string | number | null>;
}

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const board: Leaderboard = {
  benchmark: 'mera-code',
  url: FEED,
  feed: FEED,
  terms: "MERA's robots.txt permits access. The public leaderboard page does not specify a separate score license.",
  aliases: {
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
  },
  stats: {
    privateScore: { name: 'Private split total', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tasks = JSON.parse(html.match(/const tasks = (\[.*?\]);/)?.[1] ?? 'null') as { title: string }[] | null;
    const submits = JSON.parse(html.match(/const submits = (\[.*?\]);/)?.[1] ?? 'null') as MeraCodeSubmit[] | null;
    if (!tasks?.length || !submits || submits.length < 40) {
      throw new Error(`Incomplete MERA Code submissions: ${submits?.length ?? 0}`);
    }
    const titleMap = new Map(tasks.map((t) => [t.title.toLowerCase(), t.title]));
    board.parts = Object.fromEntries(tasks.map((t) => [t.title.toLowerCase(), { name: t.title, group: 'Task' }]));
    const rows: LeaderboardRow[] = [];
    for (const r of submits) {
      if (r.is_human || !r.name || typeof r.score !== 'number' || !Number.isFinite(r.score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.private_score === 'number' && Number.isFinite(r.private_score)) {
        metrics.privateScore = Math.round(r.private_score * 10000) / 100;
      }
      for (const [tk, raw] of Object.entries(r.tasks ?? {})) {
        if (!titleMap.has(tk) || raw == null) continue;
        const firstNum = typeof raw === 'number' ? raw : parseFloat(String(raw).split('/')[0]?.trim() ?? '');
        if (Number.isFinite(firstNum)) {
          metrics[tk] = Math.round(firstNum * 10000) / 100;
        }
      }
      const setting = [
        r.measurement_method,
        r.used_multi_turn && 'multi-turn',
        r.used_chat_template && 'chat template',
        r.used_system_prompt && 'system prompt',
      ].filter(Boolean).join(', ');
      const rawName = r.name.trim();
      const model = UNDATED_FAMILY.test(rawName) ? `${rawName} (snapshot unspecified)` : rawName;
      const sizeNum = Number(r.size);
      rows.push({
        model,
        score: Math.round(r.score * 10000) / 100,
        ...(setting ? { setting } : {}),
        ...(r.team_name ? { submitter: r.team_name } : {}),
        ...(Array.isArray(r.measurement_type) ? { open: r.measurement_type.includes('opened') } : {}),
        ...(Number.isFinite(sizeNum) && sizeNum > 0 ? { params: sizeNum / 1e9 } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 40);
  },
};

export default board;
