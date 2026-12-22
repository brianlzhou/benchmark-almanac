// Sage calls the public ranking Test-Mini. The paper reports separate runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const url = 'https://internrobotics.shlab.org.cn/eval/evaluation-list';
const feed = 'https://internrobotics.shlab.org.cn/eval/api/v1/benchmark/rankingList/list';
interface Entry {
  benchmark_type: string; benchmark_set?: string; model_name: string; model_type: string; submitter_name?: string;
  status: string; success_rate: number; score: number; finish_time: string;
}
interface Result { code: number; success?: boolean; data: { list: Entry[]; total_page?: number } }

function pct(n: number) {
  if (!Number.isFinite(n) || n < 0 || n > 1) throw new Error('Invalid EBench public rate');
  // Preserve the rate in the published JSON. The visual table rounds it to a tenth.
  return Number((n * 100).toPrecision(15));
}
const board: Leaderboard = {
  benchmark: 'ebench-test-mini', url,
  feed: feed + ' (public EBench generalist list, order_by=success_rate)',
  terms: 'The public leaderboard queries this list without login. Robots.txt returns the Intern Robotics homepage. The board links no separate usage terms.',
  headline: 'Test-Mini ranks policies by success rate. The separate progress score gives partial credit. Dates mark evaluation completion.',
  stats: { partialScore: { name: 'Partial score', unit: '%', better: 'higher' } },
  exactMetrics: ['partialScore'],
  aliases: { 'π0': 'pi0', 'π0.5': 'pi0-5', Pi05: 'pi0-5', Pi0: 'pi0' },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let end = false;
    for (let page = 1; page <= 20; page++) {
      // The website uses a read-only POST for the public ranking. It stops at the first empty page.
      const result = await fetchJson<Result>(feed, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_by: 'success_rate', page_num: page, page_size: 100, benchmark_type: 'ebench_generalist' }),
      });
      if (result.code !== 0 || result.success === false || !Array.isArray(result.data?.list) || result.data.list.length > 100)
        throw new Error('EBench public ranking unavailable');
      const { list, total_page } = result.data;
      if (total_page !== undefined && (!Number.isSafeInteger(total_page) || total_page < page || total_page > 20))
        throw new Error('Invalid EBench page count');
      if (!list.length) {
        if (total_page !== undefined) throw new Error('Unexpected empty EBench page');
        end = true;
        break;
      }
      for (const item of list) {
        const model = item.model_name?.trim();
        if (item.benchmark_type !== 'ebench_generalist' || (item.benchmark_set && item.benchmark_set !== 'ebench_generalist')
          || item.status !== '评测成功' || !model || seen.has(model) || !['agent', 'vla', 'wam'].includes(item.model_type?.toLowerCase()))
          throw new Error('Review EBench cohort, completion or model');
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(item.finish_time) ||
          !Number.isFinite(Date.parse(item.finish_time)) ||
          new Date(Date.parse(item.finish_time) + 8 * 3600000).toISOString().slice(0, 19) !== item.finish_time.slice(0, 19))
          throw new Error('Invalid EBench completion date');
        seen.add(model);
        const icl = model === 'GPT-6-Astra-ICL';
        const score = pct(item.success_rate);
        const partialScore = pct(item.score);
        if (partialScore < score) throw new Error('Inconsistent EBench success and partial score');
        rows.push({ model: icl ? 'GPT-6 Astra' : model, score, metrics: { partialScore },
          date: item.finish_time.slice(0, 10), preserveScorePrecision: true, submitter: item.submitter_name?.trim(),
          setting: icl ? 'ICL' : undefined });
      }
      if (page === total_page) { end = true; break; }
    }
    if (!end || rows.length < 17) throw new Error('Incomplete EBench public list');
    return rows;
  },
};
export default board;
