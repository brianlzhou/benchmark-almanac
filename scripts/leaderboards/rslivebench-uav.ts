// RSLiveBench-UAV evaluates embodied and multimodal models on 2D, 3D, cross-view, and reasoning drone tasks.
// Reads the live official leaderboard API at rslivebench.space with all suite and task sub-scores.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://rslivebench.space';
const FEED = 'https://rslivebench.space/api/v1/tracks/uav-main-results/releases/main-results-v1/leaderboard';

interface ApiModel {
  name: string;
  referenceUrl?: string;
  kind?: string;
  publicationStatus?: string;
  modelSizeB?: number | null;
  overallScore: number;
  suiteScores?: Record<string, number>;
  taskScores?: Record<string, number>;
}
interface ApiResponse {
  suites: { id: string; label: string }[];
  tasks: { id: string; label: string; suiteId: string }[];
  models: ApiModel[];
}

function parseEntry(m: ApiModel): { model: string; setting?: string } {
  let name = m.name.trim();
  const notes: string[] = [];
  if (/\s*\/\s*low$/i.test(name)) {
    name = name.replace(/\s*\/\s*low$/i, '').trim();
    notes.push('Low reasoning effort');
  } else if (/-low$/i.test(name)) {
    name = name.replace(/-low$/i, '').trim();
    notes.push('Low reasoning effort');
  }
  const res = name.match(/\s+\((\d+K)\)$/i);
  if (res) {
    name = name.slice(0, res.index).trim();
    notes.push(res[1]);
  }
  if (m.publicationStatus === 'preliminary') notes.push('Preliminary');
  return { model: name, setting: notes.length ? notes.join(', ') : undefined };
}

const board: Leaderboard = {
  benchmark: 'rslivebench-uav',
  url: URL,
  feed: FEED,
  terms: 'The benchmark team publishes the leaderboard and its data terms at https://rslivebench.space/.',
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<ApiResponse>(FEED);
    if (!Array.isArray(data.models) || data.models.length < 20) throw new Error('RSLiveBench-UAV API models missing');
    const suiteLabels = new Map(data.suites.map((s) => [s.id, s.label]));
    const parts: Record<string, BoardPart> = {};
    for (const s of data.suites) parts[s.id] = { name: s.label, group: 'Suite', unit: '%' };
    for (const t of data.tasks) {
      parts[t.id] = {
        name: t.label.replace(/\bcentre\b/gi, (w) => (w[0] === 'C' ? 'Center' : 'center')),
        group: suiteLabels.get(t.suiteId) ?? 'Task',
        unit: '%',
      };
    }
    board.parts = parts;
    const rows: LeaderboardRow[] = data.models.map((m) => {
      const { model, setting } = parseEntry(m);
      return {
        model,
        setting,
        score: m.overallScore,
        ...(m.referenceUrl ? { link: m.referenceUrl } : {}),
        ...(m.kind === 'open' || m.kind === 'closed' ? { open: m.kind === 'open' } : {}),
        ...(typeof m.modelSizeB === 'number' && m.modelSizeB > 0 ? { params: m.modelSizeB } : {}),
        metrics: { ...(m.suiteScores ?? {}), ...(m.taskScores ?? {}) },
      };
    });
    return checked(rows, 25);
  },
};
export default board;
