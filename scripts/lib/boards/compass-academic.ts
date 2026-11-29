// OpenCompass CompassAcademic independent runs of public text benchmarks (Apache-2.0).
// Joins hf-academic.json score columns to model-meta-info.json display names and sizes, as hellaswag.ts does.
import type { BoardSource, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

const BASE = 'https://opencompass.oss-cn-shanghai.aliyuncs.com/dev-assets/hf-research/';
export const COMPASS_ACADEMIC_FEED = `${BASE}hf-academic.json`;
export const COMPASS_ACADEMIC_URL = 'https://huggingface.co/spaces/opencompass/CompassAcademic-Leaderboard-Full-Version';
export const COMPASS_ACADEMIC_TERMS = 'OpenCompass CompassAcademic public leaderboard JSON (Apache-2.0).';

export const COMPASS_ACADEMIC_ALIASES: Record<string, string> = {
  'Gemma-2-27B-it': 'gemma-2-27b',
  'Gemma-2-9B-it': 'gemma-2-9b',
  'Llama3.1-8B-Instruct': 'llama-3-1-8b',
  'Llama3.2-3B-Instruct': 'llama-3-2-3b',
  'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
};

interface ModelMeta {
  abbr: string;
  display_name: string;
  release_type: string;
  num_param: string;
}

let cache: Promise<{ matrix: Record<string, Record<string, string>>; models: ModelMeta[] }> | undefined;
async function load() {
  if (!cache) {
    cache = (async () => {
      const matrix = await fetchJson<Record<string, Record<string, string>>>(COMPASS_ACADEMIC_FEED);
      const models = await fetchJson<ModelMeta[]>(`${BASE}model-meta-info.json`);
      return { matrix, models };
    })().catch((err) => {
      cache = undefined;
      throw err;
    });
  }
  return cache;
}

export async function compassAcademicRows(column: string, expectedDataset: string): Promise<LeaderboardRow[]> {
  const { matrix, models } = await load();
  const col = matrix[column];
  if (!col || col.dataset !== expectedDataset) throw new Error(`OpenCompass CompassAcademic: ${column} (${expectedDataset}) missing`);
  const rows: LeaderboardRow[] = [];
  for (const model of models) {
    const raw = col[model.abbr];
    if (!raw || raw === '-') continue;
    if (!model.display_name?.trim() || !/^\d+(?:\.\d+)?$/.test(raw) || Number(raw) > 100) continue;
    const name = model.display_name.trim();
    rows.push({
      model: name,
      score: Number(raw),
      // CompassAcademic lists Dec 2024 DeepSeek-V3 alongside DeepSeek-V3-0324; date it locally rather than via shared aliases.
      ...(name === 'DeepSeek-V3' ? { date: '2024-12-26' } : {}),
      setting: col.mode || undefined,
      open: model.release_type === 'OpenSource' ? true : model.release_type === 'API' ? false : undefined,
      params: /^\d+(?:\.\d+)?B$/.test(model.num_param) ? parseFloat(model.num_param) : undefined,
    });
  }
  return rows;
}

export const compassAcademicSource = (column: string): BoardSource => ({
  name: 'OpenCompass',
  url: COMPASS_ACADEMIC_URL,
  feed: `${COMPASS_ACADEMIC_FEED} (${column})`,
  terms: COMPASS_ACADEMIC_TERMS,
});

/** The board with OpenCompass CompassAcademic's independent runs added. Either source failing fails the read. */
export function withCompassAcademic(board: Leaderboard, column: string, expectedDataset: string): Leaderboard {
  const own = board.fetch.bind(board);
  const out: Leaderboard = {
    ...board,
    aliases: { ...COMPASS_ACADEMIC_ALIASES, ...board.aliases },
    sources: { ...board.sources, opencompass: compassAcademicSource(column) },
    async fetch() {
      const [mine, theirs] = await Promise.all([own(), compassAcademicRows(column, expectedDataset)]);
      if (board.parts) out.parts = { ...board.parts, ...out.parts };
      if (!theirs.length) throw new Error(`OpenCompass CompassAcademic has no rows for ${column}`);
      return [...mine, ...theirs.map((r) => ({ ...r, source: 'opencompass' }))];
    },
  };
  return out;
}
