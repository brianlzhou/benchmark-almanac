import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { fetchText } from '../util.ts';
import { MEDBENCH_DIM_PARTS } from './lb-ps-pub-medbench.ts';

const api = 'https://medbench.opencompass.org.cn/api/v1/base/evaluation/';
export const periods = api + 'period/list?genre=1';
const dimensions = {
  medKnowledgeDim: 'medKnowledge', medLangGenDim: 'medLangGen', medComplexInferDim: 'medComplexInfer',
  medSeeDim: 'medSee', medSafetyEthicsDim: 'medSafetyEthics',
} as const;
const originals = {
  medExamDim: 'MedExam', medHcDim: 'MedHC', medMcDim: 'MedMC', medSpeQaDim: 'MedSpeQA', medHgDim: 'MedHG',
  medDgDim: 'MedDG', imcsV2MrgDim: 'IMCS-V2-MRG', dbmhgDim: 'DBMHG', cmbClinDim: 'CMB-Clin',
  ddxBasicDim: 'DDx-Basic', ddxAdvancedDim: 'DDx-Advanced', medTreatDim: 'MedTreat', cmeEeDim: 'CMeEE',
  cmeIeDim: 'CMeIE', chipCdeeDim: 'CHIP-CDEE', chipCdnDim: 'CHIP-CDN', chipCtcDim: 'CHIP-CTC',
  smdocDim: 'SMDoc', medSafetyDim: 'MedSafety', drugCaDim: 'DrugCA',
};
const currentSets = {
  medExamDim: 'MedExam', medHcDim: 'MedHC', medMcDim: 'MedMC', medSpeQaDim: 'MedSpeQA', medHgDim: 'MedHG',
  medLitQaDim: 'MedLitQA', medRehabDim: 'MedRehab', medRxPlanDim: 'MedRxPlan', medPsychCareDim: 'MedPsychCare',
  medPsychQaDim: 'MedPsychQA', medRecordGenDim: 'MedRecordGen', medPopularDim: 'MedPopular',
  medSummaryDim: 'MedSummary', medExplainDim: 'MedExplain', medTeachDim: 'MedTeach',
  cmbClinExtendedDim: 'CMB-Clin-extended', ddxAdvancedDim: 'DDx-advanced', medTreatDim: 'MedTreat',
  medOutcomeDim: 'MedOutcome', medAnalysisDim: 'MedAnalysis', medDiagDim: 'MedDiag', medDifferDim: 'MedDiffer',
  medCareDim: 'MedCare', medPrimaryDim: 'MedPrimary', medPhmDim: 'MedPHM', smdocDim: 'SMDoc',
  medRxCheckDim: 'MedRxCheck', medInsureCheckDim: 'MedInsureCheck', medInsureCalcDim: 'MedInsureCalc',
  medChartQcDim: 'MedChartQC', medReportQcDim: 'MedReportQC', medPathQcDim: 'MedPathQC',
  medTermDim: 'MedTerm', medSynonymDim: 'MedSynonym', medSafetyDim: 'MedSafety', medEthicsDim: 'MedEthics',
};

// The public evaluation types differ by period. The displayed date range for v5
// conflicts with its description. Use the period ID and API version together.
const tracks = {
  v1: { periodId: 1, type: 2, label: 'Self-test Leaderboard', status: 2, minimum: 104, components: originals,
    rule: 'average score (out of 100) of a model across the evaluation datasets of all capability dimensions' },
  v5: { periodId: 7, type: 1, label: 'Leaderboard', status: 5, minimum: 42, components: currentSets,
    rule: "arithmetic mean of a model's scores across the 5 capability dimensions" },
  v6: { periodId: 11, type: 1, label: 'Leaderboard', status: 5, minimum: 8, components: currentSets,
    rule: "arithmetic mean of a model's scores across the 5 capability dimensions" },
} as const;
type Version = keyof typeof tracks;
interface Period {
  periodId: number;
  version: string;
  explain: string;
  evaluationType: { value: number; label: string }[];
}
interface Item {
  isPublic: number;
  status: number;
  rank?: number;
  completionTokens?: string;
  genre: number;
  modelName: string;
  parametersScale: string | number;
  sourceType: number;
  releasedAt: string;
  evaluationAt: string;
  scores: Record<string, unknown>;
}
interface Page {
  pageData: { page: number; pageSize: number; count: number };
  list: Item[];
}

export function billions(value: unknown) {
  if (value === 'N/A') return undefined;
  const parsed = /^(0|[1-9]\d*)(?:\.(\d+))?([BT])?$/.exec(String(value));
  if (!parsed || (typeof value !== 'number' && typeof value !== 'string')) throw new Error('Unknown MedBench parameter scale');
  const count = Number(parsed[1] + '.' + (parsed[2] ?? '0') + (parsed[3] === 'T' ? 'e3' : ''));
  if (!Number.isFinite(count) || count <= 0 || Number(count.toPrecision(4)) !== count)
    throw new Error('Invalid or lossy MedBench parameter count');
  return count;
}

function score(raw: unknown) {
  if ((typeof raw !== 'string' && typeof raw !== 'number') || !/^(0|[1-9]\d{0,2})(\.\d+)?$/.test(String(raw)) || Number(raw) > 100)
    throw new Error('Invalid MedBench score');
  return Number(raw);
}

function date(stamp: string) {
  if (!/^\d{4}-\d\d-\d\d [0-2]\d:[0-5]\d:[0-5]\d$/.test(stamp)) throw new Error('Invalid MedBench timestamp');
  const iso = stamp.replace(' ', 'T') + 'Z';
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 19) !== iso.slice(0, 19))
    throw new Error('Invalid MedBench date');
  return stamp.slice(0, 10);
}

async function request<T>(url: string, args?: object): Promise<T> {
  const init: RequestInit = args ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(args) } : {};
  const response = JSON.parse(await fetchText(url, { ...init, redirect: 'error' }, 1, 30_000));
  if (response?.code !== 0 || !Array.isArray(response.data?.list)) throw new Error('MedBench response changed');
  return response.data;
}

const boardURL = 'https://medbench.opencompass.org.cn/leaderboard';

// Display the provider's rounded run totals in thousands. The generic tokens column is per task.
function completionThousands(item: Item) {
  const m = /^(\d+)k$/.exec(item.completionTokens ?? '');
  if (!m || !Number.isSafeInteger(Number(m[1]))) throw new Error('Unknown MedBench token unit');
  return Number(m[1]);
}

async function periodInfo(version: Version) {
  const track = tracks[version];
  const info = await request<{ list: Period[] }>(periods);
  const candidates = info.list.filter(p => p.version === version || p.periodId === track.periodId);
  const target = candidates[0];
  if (candidates.length !== 1 || target.version !== version || target.periodId !== track.periodId ||
      !Array.isArray(target.evaluationType) || typeof target.explain !== 'string' || !target.explain.includes(track.rule))
    throw new Error('MedBench period or scoring rule changed for ' + version);
  return target;
}

async function roster(version: Version, target: Period, selfTest = false) {
  const track = tracks[version];
  const type = selfTest ? 2 : track.type;
  const label = selfTest ? 'Self-test Leaderboard' : track.label;
  const minimum = selfTest && version === 'v5' ? 71 : track.minimum;
  if (target.evaluationType.filter(t => t.value === type).length !== 1 ||
      !target.evaluationType.some(t => t.value === type && t.label === label))
    throw new Error('MedBench leaderboard type changed');
  const keys = ['overallScore', ...Object.keys(dimensions), ...Object.keys(track.components)];
  const items: Item[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  const pageSize = 100;
  for (let page = 1; page <= 20; page++) {
    const { pageData: meta, list } = await request<Page>(api + 'list/' + version, {
      page, pageSize, evaluationType: type, dimensionId: 0, genre: 1,
      sourceType: 0, sortField: '', sort: '', periodId: track.periodId,
    });
    if (!meta || meta.page !== page || meta.pageSize !== pageSize || !Number.isSafeInteger(meta.count) ||
        meta.count < minimum || meta.count > 20 * pageSize || (total !== undefined && total !== meta.count) ||
        list.length !== Math.min(pageSize, meta.count - items.length))
      throw new Error('MedBench page count or coverage changed');
    total = meta.count;
    for (const item of list) {
      if (item.genre !== 1 || item.isPublic !== 1 || item.status !== track.status)
        throw new Error('MedBench public roster changed');
      const model = item.modelName;
      if (typeof model !== 'string' || !model || model !== model.trim().replace(/\s+/g, ' ') ||
          ![1, 2].includes(item.sourceType)) throw new Error('Invalid MedBench participant');
      if (Object.keys(item.scores).length !== keys.length || !keys.every(key => Object.hasOwn(item.scores, key)))
        throw new Error('MedBench evaluation sets changed');
      for (const key of keys) score(item.scores[key]);
      // v6 has no rank field. Validate the order without inventing a rank.
      if ((item.rank === undefined ? version !== 'v6' : item.rank !== items.length + 1) ||
          (items.length && score(items[items.length - 1].scores.overallScore) < score(item.scores.overallScore)))
        throw new Error('MedBench rank changed');
      if (version === 'v6') completionThousands(item);
      date(item.evaluationAt);
      date(item.releasedAt);
      const id = JSON.stringify([model, type === 2 ? item.evaluationAt : null]);
      if (seen.has(id)) throw new Error('Duplicate MedBench submission');
      seen.add(id);
      items.push(item);
    }
    if (items.length === total) break;
  }
  if (items.length !== total || items.length < minimum) throw new Error('Incomplete MedBench roster');
  return items;
}

function rankedRows(version: Version, items: Item[]): LeaderboardRow[] {
  return items.map(item => {
    const metrics: Record<string, number> = {};
    for (const [field, key] of Object.entries(dimensions)) metrics[key] = score(item.scores[field]);
    for (const field of Object.keys(tracks[version].components)) metrics[field] = score(item.scores[field]);
    if (version === 'v6') metrics.completionThousands = completionThousands(item);
    const params = billions(item.parametersScale);
    // The 2024 self-test list has repeated names, even at the same size.
    const setting = version === 'v1' ? 'Self-test · ' + (params ? params + 'B · ' : '') + item.evaluationAt : undefined;
    return { model: item.modelName, score: score(item.scores.overallScore), metrics, setting, params,
      date: date(item.evaluationAt), reportedRelease: date(item.releasedAt), open: item.sourceType === 1,
      preserveSourceNumbers: true };
  });
}

function selfTests(version: 'v5' | 'v6', items: Item[], retrieved: string, resolve: (name: string) => string | undefined): MeasureTable {
  const fields = [
    ['overallScore', 'Overall score'],
    ...Object.entries(dimensions).map(([field, key]) => [field, MEDBENCH_DIM_PARTS[key].name]),
    ...Object.entries(currentSets),
  ];
  const columns: MeasureColumn[] = fields.map(([, name]) => ({
    name, definition: name + ' on the MedBench ' + version + ' self-test leaderboard.', unit: 'score', better: 'higher', kind: 'score',
  }));
  if (version === 'v6') columns.push({ name: 'Completion tokens', definition: 'Reported run total in thousands.',
    unit: 'thousands', better: null, kind: 'stat' });
  return {
    key: 'self-test-' + version, title: 'Self-test submissions (' + version + ')', source: boardURL, retrieved,
    locator: 'Language models · period ' + tracks[version].periodId + ' · Self-test Leaderboard',
    condition: 'These submissions use the self-test track. The main leaderboard reports separate evaluations.',
    note: 'The submission timestamp distinguishes repeated names. Parameter sizes appear as submitted.',
    columns,
    rows: items.map(item => {
      const values = fields.map(([key]) => score(item.scores[key]));
      if (version === 'v6') values.push(completionThousands(item));
      const model = resolve(item.modelName);
      const size = item.parametersScale;
      // Keep literal labels, including the unusual sizes printed on the v5 self-test board.
      if (typeof size !== 'string' || !/^(N\/A|\d+(?:\.\d+)?[BT]|0p6B|(?:27|32|1000)BB)$/.test(size))
        throw new Error('Review MedBench self-test size');
      const setting = (size === 'N/A' ? '' : size + ' · ') + item.evaluationAt;
      return { label: item.modelName, ...(model ? { model } : {}), setting, values };
    }),
  };
}

export function periodBoard(version: Version, benchmark: string, headline: string, aliases: Record<string, string> = {}): Leaderboard {
  const track = tracks[version];
  const parts: Record<string, BoardPart> = { ...MEDBENCH_DIM_PARTS };
  for (const [key, name] of Object.entries(track.components)) parts[key] = { name, group: 'Evaluation set' };
  const board: Leaderboard = {
    benchmark, url: boardURL,
    feed: api + 'list/' + version + ' (periodId=' + track.periodId + ', evaluationType=' + track.type + ', genre=1)',
    terms: 'Public MedBench leaderboard, Shanghai AI Laboratory and OpenCompass. https://medbench.opencompass.org.cn/',
    retainDatedRuns: true, headlineFromFeed: true, partsFromFeed: true,
    headline, parts, aliases, aliasesOnly: true,
    async fetch() { return rankedRows(version, await roster(version, await periodInfo(version))); },
  };
  if (version === 'v6') board.stats = {
    completionThousands: { name: 'Completion tokens', unit: 'thousands', note: 'Reported run total in thousands.' },
  };
  if (version !== 'v1') board.fetchWithTables = async (resolve, retrieved) => {
    const target = await periodInfo(version);
    const main = await roster(version, target);
    const self = await roster(version, target, true);
    const runs = new Set(main.map(r => JSON.stringify([r.modelName, r.evaluationAt, r.scores.overallScore])));
    if (self.some(r => runs.has(JSON.stringify([r.modelName, r.evaluationAt, r.scores.overallScore]))))
      throw new Error('MedBench returned the same run in both tracks');
    return { rows: rankedRows(version, main), tables: { [benchmark]: [selfTests(version, self, retrieved, resolve)] } };
  };
  return board;
}
