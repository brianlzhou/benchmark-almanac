// PL-MTEB (Polish Massive Text Embedding Benchmark) evaluates text embedding models across 32 Polish NLP tasks in 5 groups.
// Reads data.json directly from the live static Hugging Face Space PL-MTEB/leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/PL-MTEB/leaderboard';
const FEED = `${SPACE}/raw/main/data.json`;

interface TaskDef {
  id: string;
  name: string;
  groupId: string;
}
interface ModelMeta {
  id: string;
  name: string;
  url?: string;
}
interface ResultEntry {
  id: string;
  results: Record<string, { main_score?: number }>;
}
interface Payload {
  taskGroups: { id: string }[];
  tasks: TaskDef[];
  models: ModelMeta[];
  results: ResultEntry[];
}

const board: Leaderboard = {
  benchmark: 'pl-mteb',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space JSON file, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Mean main score (0 to 100 scale) across all 32 PL-MTEB tasks, with per-group means in parts.',
  parts: {
    Classification: { name: 'Classification', group: 'Task group' },
    Clustering: { name: 'Clustering', group: 'Task group' },
    PairClassification: { name: 'Pair Classification', group: 'Task group' },
    STS: { name: 'Semantic Textual Similarity', group: 'Task group' },
    Retrieval: { name: 'Retrieval', group: 'Task group' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const metaById = new Map(data.models.map((m) => [m.id, m]));
    const tasksByGroup = new Map<string, string[]>();
    for (const t of data.tasks) {
      const list = tasksByGroup.get(t.groupId) ?? [];
      list.push(t.id);
      tasksByGroup.set(t.groupId, list);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of data.results) {
      const meta = metaById.get(r.id);
      const name = (meta?.name ?? r.id).trim();
      const allScores: number[] = [];
      for (const t of data.tasks) {
        const s = r.results[t.id]?.main_score;
        if (typeof s === 'number' && Number.isFinite(s)) allScores.push(s);
      }
      if (allScores.length !== data.tasks.length) continue;

      const metrics: Record<string, number> = {};
      for (const [grp, taskIds] of tasksByGroup.entries()) {
        const gVals = taskIds
          .map((id) => r.results[id]?.main_score)
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        if (gVals.length === taskIds.length) {
          metrics[grp] = round(gVals.reduce((a, b) => a + b, 0) / gVals.length, 2);
        }
      }

      rows.push({
        model: name,
        score: round(allScores.reduce((a, b) => a + b, 0) / allScores.length, 2),
        link: meta?.url?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`PL-MTEB row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
