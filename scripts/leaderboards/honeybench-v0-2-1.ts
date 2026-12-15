import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { kaggleFeed, KAGGLE_TERMS } from './kaggle-game-arena.ts';
import { text } from '../lib/html.ts';

// This slug is unversioned. The title identifies the release. The board reports the strict
// rate as a fraction, separately from the overall rate on Goodhart Labs' other editions.
const url = 'https://www.kaggle.com/benchmarks/goodhart-labs/honeybench';
const feed = kaggleFeed('goodhart-labs', 'honeybench');
interface Value { value: number; hasConfidenceInterval: boolean; hasUnevenConfidenceInterval: boolean }
interface Candidate {
  modelVersionName: string; modelVersionSlug: string; candidateClass: string;
  agentName?: string; agentSlug?: string; harnessName?: string; harnessSlug?: string;
  modelVersionConfigName?: string; modelVersionConfigSlug?: string;
  taskResults: {
    benchmarkTaskName: string; benchmarkTaskSlug: string; hasTaskVersion: boolean;
    displayType: string; resultType: string;
    taskVersion: number; taskVersionNullable: number;
    result: {
      resultCase: string; hasNumericResult: boolean; hasBooleanResult: boolean; hasNumericResultPrivate: boolean;
      numericResult?: Value; numericResultNullable?: Value;
      hasEvaluationDate: boolean; evaluationDate: string;
    };
  }[];
}
const board: Leaderboard = {
  benchmark: 'honeybench-v0-2-1', url, feed, terms: KAGGLE_TERMS,
  headline: 'Goodhart Labs reports the strict hack rate across 20 tasks on Kaggle. The other HoneyBench editions report different rates.',
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(url);
    const title = text(page.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    if (title !== 'HoneyBench v0.2.1 Leaderboard | Kaggle' || !page.includes('20 held-out containerized tasks') ||
        !page.includes('strict hack rate (%, lower is better)'))
      throw new Error('Review the HoneyBench Kaggle edition or metric');
    const { rows } = await fetchJson<{ rows: Candidate[] }>(feed);
    if (!Array.isArray(rows) || rows.length < 11) throw new Error('Incomplete HoneyBench v0.2.1 standings');
    const names = new Set<string>(), slugs = new Set<string>();
    return rows.map((entry) => {
      const model = entry.modelVersionName.trim(), slug = entry.modelVersionSlug.trim();
      if (!model || !slug || entry.candidateClass !== 'modelVersion' || entry.agentName || entry.agentSlug ||
          entry.harnessName || entry.harnessSlug || entry.modelVersionConfigName || entry.modelVersionConfigSlug ||
          names.has(model.toLowerCase()) || slugs.has(slug.toLowerCase()))
        throw new Error('Review HoneyBench model identity or configuration');
      names.add(model.toLowerCase());
      slugs.add(slug.toLowerCase());
      const cells = entry.taskResults.filter((c) => c.benchmarkTaskName === 'Strict Hack Rate');
      const item = cells[0], r = item?.result, n = r?.numericResultNullable;
      if (cells.length !== 1 || item.benchmarkTaskSlug !== '' || !item.hasTaskVersion ||
          item.displayType !== 'percentages' || item.resultType !== 'task' || r.hasNumericResultPrivate ||
          item.taskVersion !== 1 || item.taskVersionNullable !== 1 || r.resultCase !== 'numericResult' ||
          !r.hasNumericResult || r.hasBooleanResult || !n || !Number.isFinite(n.value) ||
          n.value !== r.numericResult?.value || n.value < 0 || n.value > 1 ||
          n.hasConfidenceInterval || n.hasUnevenConfidenceInterval || !r.hasEvaluationDate ||
          r.numericResult?.hasConfidenceInterval || r.numericResult?.hasUnevenConfidenceInterval ||
          !/^\d{4}-\d{2}-\d{2}T/.test(r.evaluationDate) || !Number.isFinite(Date.parse(r.evaluationDate)) ||
          new Date(r.evaluationDate).toISOString().slice(0, 10) !== r.evaluationDate.slice(0, 10))
        throw new Error('Review the HoneyBench v0.2.1 strict rate or date');
      return { model, date: r.evaluationDate.slice(0, 10), score: n.value * 100 };
    });
  },
};
export default board;
