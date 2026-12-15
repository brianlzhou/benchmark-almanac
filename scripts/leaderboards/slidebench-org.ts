// SlideBench (slidebench.org): category-scoped benchmark of 10 scored hosted AI presentation tools across 5 categories.
// Distinct from cataloged slidebench-pathology (arXiv:2410.11761). Resolves the published static leaderboard bundle from slidebench.org.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';

const ORIGIN = 'https://www.slidebench.org';
const URL = `${ORIGIN}/leaderboard`;

interface SlideScore {
  tool_slug: string;
  artifact_score: number;
  malleability_score: number;
}

const CATEGORIES: [string, string, string][] = [
  ['consulting-and-strategy', 'consulting', 'Consulting and Strategy'],
  ['finance-and-investor', 'finance', 'Finance and Investor'],
  ['product-and-operations', 'productOps', 'Product and Operations'],
  ['sales-and-marketing', 'sales', 'Sales and Marketing'],
  ['education-and-training', 'education', 'Education and Training'],
];

const TOOL_NAMES: Record<string, string> = {
  autopresent: 'AutoPresent',
  'beautiful-ai': 'Beautiful.ai',
  'claude-for-powerpoint': 'Claude for PowerPoint',
  gamma: 'Gamma',
  genspark: 'Genspark',
  kimi: 'Kimi',
  'microsoft-copilot': 'Microsoft Copilot',
  'notebooklm-by-google': 'NotebookLM',
  plusai: 'PlusAI',
  'xavier-ai': 'Xavier AI',
  chatgpt: 'ChatGPT',
};

const round1 = (n: number) => Number(n.toFixed(1));
const round2 = (n: number) => Number(n.toFixed(2));
const slidebenchScore = (artifact: number, malleability: number) => round1(artifact * (1 + 0.03 * malleability));

async function resolveScoresUrl(): Promise<string> {
  const html = await fetchText(URL);
  const idxMatch = html.match(/src="(\/assets\/index-[^"]+\.js)"/);
  if (!idxMatch) throw new Error('SlideBench index bundle not found');
  const idxJs = await fetchText(`${ORIGIN}${idxMatch[1]}`);
  const clientMatch = idxJs.match(/assets\/(slidebenchClient-[A-Za-z0-9_-]+\.js)/);
  if (!clientMatch) throw new Error('SlideBench client chunk not found');
  const clientJs = await fetchText(`${ORIGIN}/assets/${clientMatch[1]}`);
  const staticMatch = clientJs.match(/(staticContent-[A-Za-z0-9_-]+\.js)/);
  if (!staticMatch) throw new Error('SlideBench staticContent chunk not found');
  const staticJs = await fetchText(`${ORIGIN}/assets/${staticMatch[1]}`);
  const scoresMatch = staticJs.match(/(leaderboard-scores-[A-Za-z0-9_-]+\.js)/);
  if (!scoresMatch) throw new Error('SlideBench leaderboard-scores chunk not found');
  return `${ORIGIN}/assets/${scoresMatch[1]}`;
}

const board: Leaderboard = {
  benchmark: 'slidebench-org',
  url: URL,
  feed: `${URL} (resolved static leaderboard-scores Vite bundle)`,
  terms: 'SlideBench publishes benchmark scores publicly on slidebench.org with robots.txt allowing / and index,follow metadata.',
  harnesses: 'system',
  headline: 'Unweighted mean of the five published category SlideBench scores, using the site formula artifact_score * (1 + 0.03 * malleability_score).',
  parts: Object.fromEntries(CATEGORIES.map(([, k, name]) => [k, { name, group: 'Category', unit: 'score' as const }])),
  stats: {
    artifactScore: { name: 'Mean Artifact Score', unit: 'score', better: 'higher', note: 'Mean Artifact Score across the five business categories.' },
    malleabilityScore: { name: 'Mean Malleability Score', unit: 'score', better: 'higher', note: 'Mean Malleability Score (0 to 4) across the five business categories.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const scoresUrl = await resolveScoresUrl();
    const js = await fetchText(scoresUrl);
    const brace = js.indexOf('{');
    if (brace < 0) throw new Error('SlideBench scores bundle missing object literal');
    const byCat = jsLiteral<Record<string, SlideScore[]>>(js, brace);
    const toolMap = new Map<string, { scores: Record<string, number>; arts: number[]; mals: number[] }>();
    for (const [slug, key] of CATEGORIES) {
      const entries = byCat[slug];
      if (!Array.isArray(entries) || !entries.length) throw new Error(`SlideBench missing category ${slug}`);
      for (const e of entries) {
        if (!e.tool_slug || !Number.isFinite(e.artifact_score) || !Number.isFinite(e.malleability_score)) continue;
        const rec = toolMap.get(e.tool_slug) ?? { scores: {}, arts: [], mals: [] };
        rec.scores[key] = slidebenchScore(e.artifact_score, e.malleability_score);
        rec.arts.push(e.artifact_score);
        rec.mals.push(e.malleability_score);
        toolMap.set(e.tool_slug, rec);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [slug, rec] of toolMap) {
      const catVals = CATEGORIES.map(([, k]) => rec.scores[k]).filter((v): v is number => v !== undefined);
      if (catVals.length !== CATEGORIES.length) continue;
      const name = TOOL_NAMES[slug] ?? slug;
      rows.push({
        model: name,
        harness: name,
        score: round2(catVals.reduce((a, b) => a + b, 0) / catVals.length),
        link: `${ORIGIN}/tools/${slug}`,
        metrics: {
          ...rec.scores,
          artifactScore: round2(rec.arts.reduce((a, b) => a + b, 0) / rec.arts.length),
          malleabilityScore: round2(rec.mals.reduce((a, b) => a + b, 0) / rec.mals.length),
        },
      });
    }
    if (rows.length < 5) throw new Error(`SlideBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
