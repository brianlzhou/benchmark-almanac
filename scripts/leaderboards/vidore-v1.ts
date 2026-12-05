import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
const NAMES = ['VidoreArxivQARetrieval','VidoreDocVQARetrieval','VidoreInfoVQARetrieval','VidoreShiftProjectRetrieval','VidoreSyntheticDocQAAIRetrieval','VidoreSyntheticDocQAEnergyRetrieval','VidoreSyntheticDocQAGovernmentReportsRetrieval','VidoreSyntheticDocQAHealthcareIndustryRetrieval','VidoreTabfquadRetrieval','VidoreTatdqaRetrieval'];
const TREE = 'https://api.github.com/repos/embeddings-benchmark/results/git/trees/main?recursive=1';
const RAW = 'https://raw.githubusercontent.com/embeddings-benchmark/results/main/';
const board: Leaderboard = { benchmark: 'vidore-v1', url: 'https://huggingface.co/spaces/vidore/vidore-leaderboard', feed: TREE, terms: 'Public MTEB results repository used by the ViDoRe leaderboard.', stats: { ndcgAt5: { name: 'Mean nDCG@5', unit: 'score', better: 'higher' } }, async fetch() {
  const tree = (await fetchJson<{tree?: {path:string}[]}>(TREE)).tree ?? [];
  const groups = new Map<string,string[]>();
  for (const x of tree) { const m=x.path.match(/^results\/([^/]+)\/([^/]+)\/(Vidore[^/]+)\.json$/); if (!m || !NAMES.includes(m[3])) continue; const key=`${m[1]}/${m[2]}`; const a=groups.get(key) ?? []; a.push(m[3]); groups.set(key,a); }
  const complete=[...groups.entries()].filter(([,v])=>NAMES.every(n=>v.includes(n))).slice(0,60);
  const out: LeaderboardRow[]=[];
  for (const [key] of complete) { const paths=NAMES.map(n=>`${RAW}results/${key}/${n}.json`); const docs=await Promise.all(paths.map(async p=>JSON.parse((await fetchText(p)).replace(/\bNaN\b/g,'null')))); const scores=docs.map(d=>d?.scores?.test?.[0]?.ndcg_at_5).filter((x):x is number=>typeof x==='number'&&Number.isFinite(x)); if(scores.length!==NAMES.length) continue; out.push({model:key.split('/')[0].replace(/__/g,'/'),score:scores.reduce((a,b)=>a+b,0)/scores.length,metrics:{ndcgAt5:scores.reduce((a,b)=>a+b,0)/scores.length}}); }
  if (!out.length) throw new Error('No complete ViDoRe v1 MTEB results'); return out;
} };
export default board;
