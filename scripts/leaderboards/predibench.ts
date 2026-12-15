// Presage Labs publishes the four Plotly panels in the public About page at this revision.
// Its LeaderboardTable.tsx lines 25–37, 75–85 and 155 select seven-day average return.
// The backend first sorts by cumulative profit. That is a different field.
// model_performance.py lines 121–146, 152–218 and 390–398 distinguish the two scales.
// The figures carry no run dates. The market and random controls are not model runs.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const revision = '7599973b807463b67f17bf2ffa3d44b0872e9229';
const site = 'https://github.com/PresageLabs/PrediBench/blob/' + revision + '/predibench-frontend-react/src/content/about.md#results';
const root = 'https://raw.githubusercontent.com/PresageLabs/PrediBench/' + revision + '/predibench-frontend-react/public/';
const panel = root + 'model_performance_comprehensive_analysis/';
const returns = panel + 'average_return_ranking.json';
const brier = panel + 'brier_score_ranking.json';
const pages = root + 'sources_vs_performance_analysis/webpage_sources_vs_returns.json';
const digest = new Map([
  [returns, 'fef8acdcd51c109c38d011c5d9552990f6b0c60efb2c34802d396b06219918e9'],
  [brier, 'daf7c79159e4d221915c1c3e18174fedc0789da7927f1dd5edfee80ab086d0da'],
  [pages, '547d0fb8544e232683ad1c52ca506155638ca9084c5370dbc9b9bc7df16d36f2'],
]);

type Encoded = { dtype: string; bdata: string };
type Series = { type: string; name?: string; x: Encoded | string[]; y: Encoded; customdata?: string[] };

async function readPanel(url: string, kind: 'bar' | 'scatter', unit: string): Promise<Series> {
  const body = await fetchText(url, {}, 1);
  if (createHash('sha256').update(body).digest('hex') !== digest.get(url)) {
    throw new Error('PrediBench changed a fixed chart. Check the revision and model labels.');
  }
  const { data, layout } = JSON.parse(body);
  if (data?.length !== 1 || data[0].type !== kind || layout?.yaxis?.title?.text !== unit) {
    throw new Error('PrediBench changed a series or its scale.');
  }
  return data[0] as Series;
}

function values(series: Encoded, n: number): number[] {
  if (series.dtype !== 'f8') throw new Error('Unexpected PrediBench number format.');
  const bytes = Buffer.from(series.bdata, 'base64');
  if (bytes.length !== n * 8) throw new Error('Incomplete PrediBench series.');
  const result = Array.from({ length: n }, (_, i) => bytes.readDoubleLE(i * 8));
  if (!result.every(Number.isFinite)) throw new Error('Nonfinite PrediBench value.');
  return result;
}

function bars(t: Series, title: string): Map<string, number> {
  if (t.name !== title || !Array.isArray(t.x) || new Set(t.x).size !== 19 || t.x.length !== 19) {
    throw new Error('Unexpected PrediBench model set.');
  }
  const y = values(t.y, 19);
  return new Map(t.x.map((name, i) => [name, y[i]]));
}

// The "Brier Score vs LMSys" panel and the analysis script's exact model IDs
// disambiguate Grok 4, the 2507 Qwen Instruct model and the Llama Instruct model.
// Unversioned Gemini and R1 labels must not resolve to the latest catalog entry.
const uncertain = new Set(['Gemini 2.5 Flash', 'Gemini 2.5 Pro', 'DeepSeek R1']);
const controls = new Set(['Market baseline', 'Random Baseline']);

const board: Leaderboard = {
  benchmark: 'predibench',
  url: site,
  feed: returns,
  terms: 'Presage Labs publishes aggregate results in the public PrediBench repository. This fixed report uses only the chart data.',
  static: 'paper',
  headline: 'Seven-day average return across events, in percent. The authors publish signed returns. Higher is better.',
  harnesses: 'system',
  aliases: {
    'Grok 4': 'grok-4',
    'Qwen3 235B': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3 Coder 480B': 'qwen3-coder-480b-a35b',
    'Llama 3.3 70B': 'llama-3-3-70b-instruct',
  },
  chart: {
    title: 'Webpages visited and seven-day returns',
    frontier: false,
    x: { key: 'pages', label: 'Mean webpages visited' },
    y: { key: 'score', label: 'Average return', unit: '%', better: 'higher' },
    note: 'Presage Labs reports page counts for 16 agents. It omits Sonar Deep Research from this comparison.',
  },
  stats: {
    brier: { name: 'Brier score', unit: 'brier', better: 'lower', note: 'Mean squared error of the probability forecasts against resolved outcomes, from 0 to 1.' },
    pages: { name: 'Mean webpages visited', unit: 'count', note: 'The page-visit chart omits Sonar Deep Research.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    // The panels have independent sort orders. Keep their original numbers.
    const gain = bars(await readPanel(returns, 'bar', 'Average Returns (%)'), '7-day Average Return');
    const error = bars(await readPanel(brier, 'bar', 'Brier Score'), 'Brier Score');
    const visit = await readPanel(pages, 'scatter', 'Average Return (%)');
    const names = visit.customdata;
    if (!names || names.length !== 16 || new Set(names).size !== 16 || Array.isArray(visit.x)) {
      throw new Error('PrediBench page-visit labels changed.');
    }
    const x = values(visit.x, names.length);
    const y = values(visit.y, names.length);
    const visits = new Map<string, number>();
    for (const [i, name] of names.entries()) {
      if (gain.get(name) !== y[i] || x[i] < 0) throw new Error('PrediBench panels disagree.');
      visits.set(name, x[i]);
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, score] of gain) {
      const loss = error.get(name);
      if (loss === undefined || loss < 0 || loss > 1) throw new Error('Missing or invalid Brier score for ' + name);
      if (controls.has(name)) continue;
      const native = name === 'Sonar Deep Research';
      const meanPages = visits.get(name);
      if (native !== (meanPages === undefined)) throw new Error('Unexpected PrediBench page coverage.');
      rows.push({
        model: uncertain.has(name) ? name + ' (snapshot unspecified)' : name,
        harness: native ? 'Perplexity' : 'smolagents',
        score,
        metrics: meanPages === undefined ? { brier: loss } : { brier: loss, pages: meanPages },
      });
    }
    if (rows.length !== 17) throw new Error('PrediBench model coverage changed.');
    return rows;
  },
};
export default board;
