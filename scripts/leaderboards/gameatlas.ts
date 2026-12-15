// GameAtlas (AllSpark Research): visual coding and spatial reasoning for game development (91 tasks).
// Reads window.GAMEATLAS_LEADERBOARD and window.GAMEATLAS_RESOURCES from the page's static data script.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, jsLiteral } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://allspark-research.github.io/GameAtlas/';

const DISCIPLINES: [string, string][] = [
  ['imageToMesh', 'Image-to-mesh'],
  ['retopology', 'Retopology'],
  ['uvUnwrapping', 'UV unwrapping'],
  ['animation', 'Animation'],
  ['sceneLayout', 'Scene layout'],
  ['camera', 'Camera'],
  ['rendering', 'Rendering'],
  ['psdComposition', 'PSD composition'],
];

interface GameAtlasModel {
  id: string;
  name: string;
  complete?: boolean;
  metrics?: number[];
  categories?: number[];
  sourceRuns?: number[];
}

interface GameAtlasResource {
  toolRounds?: number;
  toolCalls?: number;
  outputTokensM?: number;
  costUsd?: number;
}

const board: Leaderboard = {
  benchmark: 'gameatlas',
  url: PAGE,
  feed: `${PAGE} (window.GAMEATLAS_LEADERBOARD data script)`,
  terms: 'Public static GitHub Pages leaderboard published by AllSpark Research.',
  costPer: 'run',
  parts: Object.fromEntries(DISCIPLINES.map(([k, name]) => [k, { name, group: 'Discipline', unit: 'score' as const }])),
  stats: {
    firstScore: { name: 'First submission score', unit: 'score', better: 'higher', note: 'Average score before iterative revisions.' },
    toolRounds: { name: 'Median tool rounds per task', unit: 'count' },
    toolCalls: { name: 'Median tool calls per task', unit: 'count' },
    outputTokensM: { name: 'Output tokens per run', unit: 'millions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const src = html.match(/<script[^>]*src="(gameatlas-[^"]+\.js[^"]*)"/i)?.[1];
    if (!src) throw new Error('GameAtlas data script reference not found');
    const js = await fetchText(new URL(src, PAGE).href);
    const list = jsonAfter<GameAtlasModel[]>(js, 'window.GAMEATLAS_LEADERBOARD =');
    let resources: Record<string, GameAtlasResource> = {};
    const resAt = js.indexOf('window.GAMEATLAS_RESOURCES =');
    if (resAt >= 0) {
      const start = js.indexOf('{', resAt);
      if (start >= 0) resources = jsLiteral<Record<string, GameAtlasResource>>(js, start);
    }
    const rows: LeaderboardRow[] = [];
    for (const m of list) {
      if (m.complete === false) continue;
      const score = m.metrics?.[0];
      if (!m.name?.trim() || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.metrics?.[2] === 'number' && Number.isFinite(m.metrics[2])) metrics.firstScore = m.metrics[2];
      if (Array.isArray(m.categories)) {
        for (let i = 0; i < DISCIPLINES.length; i++) {
          const v = m.categories[i];
          if (typeof v === 'number' && Number.isFinite(v)) metrics[DISCIPLINES[i][0]] = v;
        }
      }
      const res = resources[m.id];
      if (res) {
        if (typeof res.toolRounds === 'number' && Number.isFinite(res.toolRounds)) metrics.toolRounds = res.toolRounds;
        if (typeof res.toolCalls === 'number' && Number.isFinite(res.toolCalls)) metrics.toolCalls = res.toolCalls;
        if (typeof res.outputTokensM === 'number' && Number.isFinite(res.outputTokensM)) metrics.outputTokensM = res.outputTokensM;
      }
      rows.push({
        model: guardAmbiguousModel(m.name),
        score,
        ...(m.sourceRuns?.length ? { trials: m.sourceRuns.length } : {}),
        ...(typeof res?.costUsd === 'number' && res.costUsd > 0 ? { cost: res.costUsd } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`GameAtlas has only ${rows.length} complete rows`);
    return rows;
  },
};

export default board;
