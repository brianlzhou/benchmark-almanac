// $OneMillion-Bench (xbench Profession Aligned track). The board at xbench.org/profession/onemillion reads
// /api/one-millions from the xbench Strapi API (see xbench-scienceqa.ts). The importer asks for every row
// rather than the page's top ten. Pass rate (share of tasks that pass the rubric, 0 to 100) is the page's
// sort and the score. Rows typed "Base" are the plain model runs, the only type the board shows. The board's
// other two columns go in `metrics`: the average rubric score ("average", %) and the economic value of the
// passed tasks ("value", US dollars, from economicValue). Keep the model’s input and output list prices.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { XBENCH_ALIASES, XBENCH_API, XBENCH_TERMS, xbenchApi } from './xbench-scienceqa.ts';

const PATH = 'one-millions?sort=passRate:desc&pagination[limit]=100&populate[model][populate]=company';

interface Entry {
  id: number;
  type: string;
  publishedAt: string;
  passRate: number;
  average: number;
  economicValue: string | number;
  model: { name: string; pricingInput: number; pricingOutput: number; releaseDate: string };
}
interface Report {
  data: Entry[];
  meta: { pagination: { start: number; limit: number; total: number } };
}
const date = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
const nonnegative = (n: number) => Number.isFinite(n) && n >= 0;
const percent = (n: number) => nonnegative(n) && n <= 100;

export function readOneMillion(report: Report): LeaderboardRow[] {
  const page = report?.meta?.pagination;
  // The complete December 21 listing has 13 entries. The site only shows ten at a time.
  if (!Array.isArray(report?.data) || report.data.length < 13 || page?.start !== 0 ||
      !Number.isInteger(page.limit) || page.total !== report.data.length || page.total > page.limit)
    throw new Error('OneMillion: incomplete listing or pagination changed');
  const ids = new Set<number>();
  const observations = new Set<string>();
  return report.data.map(e => {
    const model = e?.model?.name?.trim();
    const published = e?.publishedAt?.slice(0, 10);
    if (!model || !Number.isSafeInteger(e.id) || e.id <= 0 || ids.has(e.id) || e.type !== 'Base' ||
        !date(published) || !/T\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(e.publishedAt) || !Number.isFinite(Date.parse(e.publishedAt)) ||
        !date(e.model.releaseDate)) throw new Error('OneMillion: invalid identity, type or date');
    const key = model + '\t' + published;
    if (observations.has(key)) throw new Error('OneMillion: duplicate observation for ' + model);
    ids.add(e.id);
    observations.add(key);
    const value = typeof e.economicValue === 'string' && /^\d+(?:\.\d+)?$/.test(e.economicValue) ?
      Number(e.economicValue) : e.economicValue;
    if (typeof value !== 'number' || !nonnegative(value) || !percent(e.passRate) || !percent(e.average) ||
        !nonnegative(e.model.pricingInput) || !nonnegative(e.model.pricingOutput))
      throw new Error('OneMillion: incomplete measurements for ' + model);
    // xbench posts more than one Base result for the same checkpoint. Identify each by its
    // publication day. This field does not establish when xbench ran the evaluation.
    return {
      model, setting: 'Base · published ' + published, score: e.passRate, reportedRelease: e.model.releaseDate,
      preserveSourceNumbers: true,
      metrics: { average: e.average, priceIn: e.model.pricingInput, priceOut: e.model.pricingOutput, value },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'onemillion-bench',
  url: 'https://xbench.org/profession/onemillion',
  feed: XBENCH_API + PATH,
  terms: XBENCH_TERMS,
  aliases: XBENCH_ALIASES,
  stats: {
    average: { name: 'Average rubric score', unit: '%', better: 'higher' },
    priceIn: { name: 'Input price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
    priceOut: { name: 'Output price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
    value: { name: 'Economic value of passed tasks', unit: 'usd', better: 'higher' },
  },
  headline: 'Pass rate across the tasks. The dates beside the Base results identify when xbench published each entry. The feed gives no run dates.',
  async fetch() {
    return readOneMillion(await xbenchApi<Report>(PATH));
  },
};
export default board;
