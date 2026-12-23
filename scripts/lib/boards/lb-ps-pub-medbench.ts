// Shared reader for historical MedBench periods (v2, v3) from the public OpenCompass MedBench API.
// Reads both the submitted evaluation board (evaluationType=1) and the official frontier baseline board
// (evaluationType=3), skipping self-test entries (evaluationType=2).
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { modelKey } from '../util.ts';
import { checked } from './arxiv-span-tables.ts';
import { guardSnapshot } from './lb-ps-pub-snapshot.ts';

interface MedBenchItem {
  modelName: string;
  sourceType?: number;
  parametersScale?: string;
  evaluationAt?: string;
  releasedAt?: string;
  genre?: number;
  status?: number;
  isPublic?: number;
  scores: Record<string, string | undefined>;
}

export const MEDBENCH_DIM_PARTS = {
  medKnowledge: { name: 'Medical knowledge QA', group: 'Dimension' },
  medLangGen: { name: 'Medical language generation', group: 'Dimension' },
  medComplexInfer: { name: 'Complex medical reasoning', group: 'Dimension' },
  medSee: { name: 'Medical language understanding', group: 'Dimension' },
  medSafetyEthics: { name: 'Medical safety and ethics', group: 'Dimension' },
} as const;

const DIM_FIELDS = [
  ['medKnowledge', 'medKnowledgeDim'],
  ['medLangGen', 'medLangGenDim'],
  ['medComplexInfer', 'medComplexInferDim'],
  ['medSee', 'medSeeDim'],
  ['medSafetyEthics', 'medSafetyEthicsDim'],
] as const;

async function fetchEvaluationType(version: string, periodId: number, evaluationType: number): Promise<MedBenchItem[]> {
  const url = `https://medbench.opencompass.org.cn/api/v1/base/evaluation/list/${version}`;
  const items: MedBenchItem[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        page,
        pageSize: 100,
        evaluationType,
        dimensionId: 0,
        genre: 1,
        sourceType: 0,
        sortField: '',
        sort: '',
        periodId,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`MedBench ${version} list (type ${evaluationType}) HTTP ${res.status}`);
    const json = (await res.json()) as { data?: { list?: MedBenchItem[]; pageData?: { count?: number } } };
    const batch = json.data?.list ?? [];
    items.push(...batch);
    const total = json.data?.pageData?.count ?? items.length;
    if (!batch.length || items.length >= total) break;
  }
  return items;
}

// The official v3 entry gives the August release. Resolving the bare name
// against the evaluation day instead picks the later December snapshot.
function officialGrok(official: MedBenchItem[], submitted: MedBenchItem[]) {
  const matches = [...official, ...submitted].filter(r => modelKey(r.modelName ?? '') === 'grok2');
  const row = matches[0];
  if (matches.length !== 1 || !row || !official.includes(row) || row.modelName !== 'Grok-2' ||
      row.releasedAt !== '2024-08-13 00:00:00' || row.genre !== 1 || row.isPublic !== 1 ||
      row.status !== 5 || row.sourceType !== 2 || !row.evaluationAt)
    throw new Error('MedBench v3 Grok-2 release or identity changed');
  const run = row.evaluationAt.replace(' ', 'T') + '.000Z';
  const scores = [row.scores?.overallScore, ...DIM_FIELDS.map(([, key]) => row.scores?.[key])];
  if (!Number.isFinite(Date.parse(run)) || new Date(run).toISOString() !== run || run < '2024-08-13' ||
      scores.some(s => typeof s !== 'string' || !/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s))))
    throw new Error('MedBench v3 Grok-2 run or scores changed format');
  return row;
}

export async function fetchMedBenchPeriod(version: string, periodId: number, minRows = 10): Promise<LeaderboardRow[]> {
  // Fetch official frontier baselines (type 3) and submitted leaderboard entries (type 1).
  const [official, submitted] = await Promise.all([
    fetchEvaluationType(version, periodId, 3),
    fetchEvaluationType(version, periodId, 1),
  ]);
  const grok = version === 'v3' && periodId === 3 ? officialGrok(official, submitted) : undefined;
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const r of [...official, ...submitted]) {
    const rawName = r.modelName?.trim();
    const score = Number(r.scores?.overallScore);
    if (!rawName || !Number.isFinite(score)) continue;
    const key = rawName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const metrics: Record<string, number> = {};
    for (const [mKey, field] of DIM_FIELDS) {
      const v = Number(r.scores?.[field]);
      if (Number.isFinite(v)) metrics[mKey] = v;
    }
    const paramsNum = Number(r.parametersScale);
    const dateStr = r.evaluationAt?.slice(0, 10);
    // evaluationAt is the evaluation date rather than model snapshot date, so guard undated family names.
    const model = r === grok ? 'Grok-2 (Aug 2024)' : guardSnapshot(rawName);
    rows.push({
      model,
      ...(r === grok ? { reportedRelease: '2024-08-13' } : {}),
      score,
      open: r.sourceType === 1 ? true : r.sourceType === 2 ? false : undefined,
      params: Number.isFinite(paramsNum) && paramsNum > 0 ? paramsNum : undefined,
      date: dateStr && /^\d{4}-\d\d-\d\d$/.test(dateStr) ? dateStr : undefined,
      metrics: Object.keys(metrics).length ? metrics : undefined,
    });
  }
  return checked(rows, minRows);
}
