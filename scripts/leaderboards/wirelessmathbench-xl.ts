// WirelessMathBench-XL. Authors’ project page, Chapter 5, result panels at lines 956–978.
// Read the exact printed Full score from the authors’ calibration plots. Each row repeats this score in the public subset panel.
// The first difference is Full minus S0. The public panel reverses the subtraction. Keep the printed differences and bootstrap limits.
// The authors identify two contributors to benchmark construction. Those runs are descriptive only.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://lixin.ai/WirelessMathBench-XL/";
const id = "wirelessmathbench-xl";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["Frontier calibration at a 16k answer budget", "Locked 2k calibration rows (D1–D14)", "Full = 800-item test split", "770-item strict zero-hit subset", "Δ = Full − S<sub>0</sub>", "Full 800 vs the 310-item public test subset", "Δ = Public − Full", "All scores come from one GPT-4.1-mini judge"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const panel = (key: string, n: number) => {
    const block = text.split('id="panel-'+key+'"')[1]?.split(/<div class="(?:tabpanel res-card|learn)"/)[0] || '';
    const entries = [...block.matchAll(/<li class="dc-row( is-dag)?">([\s\S]*?)<\/li>/g)];
    if (entries.length !== n) throw new Error('Unexpected calibration row count for '+key);
    return entries.map(([,dag,html]) => {
      const titles = [...html.matchAll(/ title="([^"]+: Full [^"]+)"/g)].map(m => m[1]);
      if (titles.length !== (key==='public'?1:2) || new Set(titles).size!==1) throw new Error('Inconsistent calibration labels');
      const rid = /<span class="rid">D(\d+)<\/span>/.exec(html)?.[1];
      const title = titles[0].replaceAll('−','-');
      const match = key==='public'
        ? /^(.+?): Full (\d+\.\d+)% · Public-310 (\d+\.\d+)% \[([\d.]+), ([\d.]+)\] · Δ ([+-][\d.]+) pp$/.exec(title)
        : /^(.+?): Full (\d+\.\d+)% · S0 (\d+\.\d+)% · Δ ([+-][\d.]+) pp \[([+-][\d.]+), ([+-][\d.]+)\]$/.exec(title);
      if (!match) throw new Error('Unexpected calibration cell');
      const nums = match.slice(2).map(Number);
      if (!nums.every(Number.isFinite) || nums.slice(0,2).some(x=>x<0 || x>100)) throw new Error('Invalid accuracy');
      const visible = html.split('<span class="dc-nums">')[1]?.replace(/<[^>]*>/g,' ').replaceAll('−','-');
      if (visible?.match(/[+-]?\d+\.\d+/g)?.map(Number).join('|')!==nums.join('|')) throw new Error('Tooltip and printed calibration values differ');
      const named = / \(([\d.]+)B\)$/.exec(match[1]);
      const model = named ? match[1].slice(0,-named[0].length) : match[1];
      const params = named ? Number(named[1]) : undefined;
      if (!html.includes('>'+match[1]) || !!dag!==html.includes('construction-involved, descriptive only')) throw new Error('Calibration label changed');
      return { model, params, rid, construction:!!dag, nums };
    });
  };
  const all = [...panel('frontier',5),...panel('locked',14)];
  const publicRows = panel('public',19);
  const rows: LeaderboardRow[] = all.map(({model,params,rid,construction,nums},j) => {
    const p = publicRows[j];
    const [score,s0,fullMinusS0,diffLow,diffHigh] = nums;
    const [repeated,public310,publicLow,publicHigh,publicMinusFull] = p.nums;
    if (p.model!==model.replace(/ \+ GRPO$/,'') || score!==repeated || rid!==p.rid || rid!==(j<5?undefined:String(j-4)) ||
        construction!==p.construction || construction!==['DeepSeek-R1','GPT-4o'].includes(model)) throw new Error('Calibration runs do not match');
    if (diffLow>fullMinusS0 || diffHigh<fullMinusS0 || publicLow>public310 || publicHigh<public310 ||
        Math.abs(score-s0-fullMinusS0)>.015 || Math.abs(public310-score-publicMinusFull)>.015) throw new Error('Inconsistent interval or difference');
    const setting = (rid?'Locked 2k answer budget':'16k answer budget') + (construction?', helped build the benchmark, descriptive only':'');
    const label = model==='Gemini-2.5-Flash' ? model+' (snapshot unspecified)' : model;
    return { model:label, score, params, setting,
      metrics:{ s0,fullMinusS0,diffLow,diffHigh,public310,publicLow,publicHigh,publicMinusFull } };
  });
  return checked(rows, 19);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://lixin.ai/WirelessMathBench-XL/#results",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2026/poster/139523",
  headline: "Accuracy on the full 800-item test, judged by GPT-4.1-mini. Compare within each answer budget only. The authors recommend the public 310-item subset for external comparisons.",
  aliases: {"Claude-4.0-Sonnet": "claude-sonnet-4"},
  parts: {
    s0: { name: "No detected overlap, 770 items", unit: "%", better: "higher", note: "The authors found no prompt overlap under their strict audit threshold." },
    public310: { name: "Public test subset, 310 items", unit: "%", better: "higher", note: "The authors recommend this subset for external comparisons. They withheld the other 490 items for licensing reasons." },
  },
  stats: {
    fullMinusS0: { name: "Full minus zero-hit (percentage points)", unit: "score" },
    diffLow: { name: "Full minus zero-hit, 95% lower bound (percentage points)", unit: "score" },
    diffHigh: { name: "Full minus zero-hit, 95% upper bound (percentage points)", unit: "score" },
    publicLow: { name: "Public accuracy, 95% lower bound", unit: "%" },
    publicHigh: { name: "Public accuracy, 95% upper bound", unit: "%" },
    publicMinusFull: { name: "Public minus full (percentage points)", unit: "score" },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
