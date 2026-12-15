// RAIL. Authors’ Table 1, #results, lines 736–765. MODELS and HU, lines 1136–1195. Display formula, lines 1213 and 1485–1519.
// The website displays two means, each using five equally weighted columns. Match its two-decimal display.
// Use the default LLM-as-Judge mean as the headline. The other view uses four strict accuracies and efficiency B-AUC.
// Join HU to MODELS by name and access. The order changes between tables. Keep the 640-item subset out of the main score.
// The source does not identify the Gemini 2.5 Flash snapshot.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://aims-rail.github.io/RAIL/";
const id = "rail-auditory";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["<section class=\"sec\" id=\"results\">", "Table 1. Scores (%) across the five CHC capabilities.", "Mean is the unweighted average of the five columns", "under LLM-as-Judge it gives the paper's open- and closed-source averages of 46.27 and 65.10.", "Under the strict setting, the efficiency column is B-AUC.", "Order per row: [Ga acc, judge, Gf acc, judge, Gsm acc, judge, Gs B-AUC, judge, Gc acc, judge]", "var lb = { metric: 'judge', filter: 'all', sort: 'mean', dir: -1 }", "var capVal = function (m, ci) { return m[4][ci * 2 + (lb.metric === 'judge' ? 1 : 0)]; };", "var meanVal = function (m) { var s = 0; for (var i = 0; i < 5; i++) s += capVal(m, i); return s / 5; };", "var fmt = function (v) { return v.toFixed(2); };", "fmt(mv)", "640-item human-evaluation subset", "Order: [Ga, Gf, Gsm, Gs, Gc, overall]"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const array = (key: string) => {
    const hits = text.split('var '+key+' = [');
    if (hits.length!==2 || !hits[1].includes('];')) throw new Error('RAIL array missing or repeated');
    // The project uses literal arrays with simple quoted strings. Never run the page scripts.
    const raw = hits[1].split('];')[0];
    if (/["\\]/.test(raw)) throw new Error('Unexpected RAIL literals');
    const parsed: unknown = JSON.parse('['+raw.replaceAll("'", '"')+']');
    if (!Array.isArray(parsed) || parsed.length!==26) throw new Error('RAIL table size changed');
    return parsed;
  };
  const numbers = (v: unknown,n: number): v is number[] =>
    Array.isArray(v) && v.length===n && v.every(z=>typeof z==='number' && z>=0 && z<=100);
  const subset = new Map<string,number[]>();
  for (const item of array('HU')) {
    if (!Array.isArray(item) || item.length!==3 || !numbers(item[2],6)) throw new Error('Invalid RAIL subset');
    const [name,access,values]=item;
    subset.set(name+'|'+access, values);
  }
  const rows: LeaderboardRow[] = [];
  const groupMeans: number[][] = [[],[]];
  const mean = (x: number[]) => x.reduce((s,v)=>s+v,0)/x.length;
  for (const item of array('MODELS')) {
    if (!Array.isArray(item) || item.length!==5 || !numbers(item[4],10)) throw new Error('Invalid RAIL result');
    const [name,access,type,size,v]=item;
    const key=name+'|'+access;
    const sub=subset.get(key);
    if (!sub || typeof name!=='string' || !name.trim() || !['open','closed'].includes(access) ||
        typeof type!=='string' || !type || typeof size!=='string' ||
        (access==='open' ? !/^\d+(?:\.\d+)?B$/.test(size) : size!=='')) throw new Error('Invalid RAIL system');
    subset.delete(key);
    const [strict_ga,ga,strict_gf,gf,strict_gsm,gsm,strict_gs,gs,strict_gc,gc]=v;
    const [subset_ga,subset_gf,subset_gsm,subset_gs,subset_gc,subset_overall]=sub;
    const judged=mean([ga,gf,gsm,gs,gc]);
    const strict=Number(mean([strict_ga,strict_gf,strict_gsm,strict_gs,strict_gc]).toFixed(2));
    const open=access==='open';
    groupMeans[open?0:1].push(judged);
    const model=name==='Gemini 2.5 Flash' ? name+' (snapshot unspecified)' : name;
    rows.push({model,score:Number(judged.toFixed(2)),open,params:size?Number(size.slice(0,-1)):undefined,
      metrics:{ga,gf,gsm,gs,gc,strict_ga,strict_gf,strict_gsm,strict_gs,strict_gc,strict,
        subset_ga,subset_gf,subset_gsm,subset_gs,subset_gc,subset_overall}});
  }
  if (subset.size || groupMeans[0].length!==21 || mean(groupMeans[0]).toFixed(2)!=='46.27' ||
      mean(groupMeans[1]).toFixed(2)!=='65.10') throw new Error('RAIL published group means changed');
  return checked(rows, 26);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://aims-rail.github.io/RAIL/#results",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2026/poster/139296",
  headline: "The authors rank models by the mean LLM-as-Judge score across five capabilities. Strict scoring and the 640-item human comparison have separate columns.",
  aliases: {"Gemini 3.0 Flash": "gemini-3-flash", "Phi-4-MM": "phi-4-multimodal", "Gemma-3n-E4B-it": "gemma-3n-e4b"},
  parts: {
    ga: { name: "Auditory processing", unit: "%", better: "higher", group: "LLM-as-Judge" },
    gf: { name: "Fluid reasoning", unit: "%", better: "higher", group: "LLM-as-Judge" },
    gsm: { name: "Memory", unit: "%", better: "higher", group: "LLM-as-Judge" },
    gs: { name: "Processing efficiency", unit: "%", better: "higher", group: "LLM-as-Judge" },
    gc: { name: "Acquired knowledge", unit: "%", better: "higher", group: "LLM-as-Judge" },
    strict_ga: { name: "Auditory processing (accuracy)", unit: "%", better: "higher", group: "Strict ACC / B-AUC" },
    strict_gf: { name: "Fluid reasoning (accuracy)", unit: "%", better: "higher", group: "Strict ACC / B-AUC" },
    strict_gsm: { name: "Memory (accuracy)", unit: "%", better: "higher", group: "Strict ACC / B-AUC" },
    strict_gs: { name: "Processing efficiency (B-AUC)", unit: "%", better: "higher", group: "Strict ACC / B-AUC" },
    strict_gc: { name: "Acquired knowledge (accuracy)", unit: "%", better: "higher", group: "Strict ACC / B-AUC" },
    subset_ga: { name: "Auditory processing (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
    subset_gf: { name: "Fluid reasoning (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
    subset_gsm: { name: "Memory (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
    subset_gs: { name: "Processing efficiency (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
    subset_gc: { name: "Acquired knowledge (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
    subset_overall: { name: "Overall (subset)", unit: "%", better: "higher", group: "640-item human evaluation, LLM-as-Judge" },
  },
  stats: {
    strict: { name: "Strict ACC / B-AUC mean", unit: "%", better: "higher", note: "The authors average four strict accuracies and the efficiency B-AUC with equal weights." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
