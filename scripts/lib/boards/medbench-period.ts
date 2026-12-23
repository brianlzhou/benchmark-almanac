import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { fetchText } from '../util.ts';
import { MEDBENCH_DIM_PARTS } from './lb-ps-pub-medbench.ts';
import { atomicFields, atomicRules, checkRelease, omniFields, signedColumns, signedValues, type MedBenchField } from './medbench-v6.ts';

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

function languageFields(sets: Record<string, string>): MedBenchField[] {
  return [
    ...Object.entries(dimensions).map(([source, key]) => ({ source, key, ...MEDBENCH_DIM_PARTS[key] })),
    ...Object.entries(sets).map(([key, name]) => ({ source: key, key, name, group: 'Evaluation set' })),
  ];
}

// The public evaluation types differ by period and tab. The displayed date
// range for v5 conflicts with its description. Pin the ID and API version.
const tracks = {
  v1: { version: 'v1', genre: 1, periodId: 1, type: 2, label: 'Self-test Leaderboard', status: 2,
    minimum: 104, fields: languageFields(originals),
    rule: 'average score (out of 100) of a model across the evaluation datasets of all capability dimensions' },
  v5: { version: 'v5', genre: 1, periodId: 7, type: 1, label: 'Leaderboard', status: 5,
    minimum: 42, fields: languageFields(currentSets),
    rule: "arithmetic mean of a model's scores across the 5 capability dimensions" },
  v6: { version: 'v6', genre: 1, periodId: 11, type: 1, label: 'Leaderboard', status: 5,
    minimum: 8, fields: languageFields(currentSets),
    rule: "arithmetic mean of a model's scores across the 5 capability dimensions" },
  omni: { version: 'v6', genre: 3, periodId: 12, type: 1, label: 'Leaderboard', status: 5,
    minimum: 8, fields: omniFields,
    rule: "arithmetic mean of a model's scores across the 3 capability dimensions" },
  atomic: { version: 'v6', genre: 4, periodId: 13, type: 1, label: 'Leaderboard', status: 5,
    minimum: 5, fields: atomicFields,
    rule: 'arithmetic mean of the model’s scores across the five capability dimensions' },
} as const;
type Track = typeof tracks[keyof typeof tracks];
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
  genre?: number;
  modelName: string;
  parametersScale: string | number;
  sourceType: number;
  releasedAt: string;
  evaluationAt: string;
  scores: Record<string, unknown>;
  illusionScore?: Record<string, unknown>;
}
interface Page {
  pageData: { page: number; pageSize: number; count: number };
  list: Item[];
  tableHeader?: { column: string; columnName: string }[];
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

async function periodInfo(track: Track) {
  const { version, genre } = track;
  const info = await request<{ list: Period[] }>(genre === 1 ? periods : api + 'period/list?genre=' + genre);
  const candidates = info.list.filter(p => p.version === version || p.periodId === track.periodId);
  const target = candidates[0];
  if (candidates.length !== 1 || target.version !== version || target.periodId !== track.periodId ||
      !Array.isArray(target.evaluationType) || typeof target.explain !== 'string' || !target.explain.includes(track.rule))
    throw new Error('MedBench period or scoring rule changed for ' + version);
  return target;
}

function listUrl(track: Track) {
  return (track.genre === 4 ? 'https://medbench.opencompass.org.cn/api/v1/base/atomic/' : api) + 'list/' + track.version;
}

function checkHeaders(track: Track, headers: Page['tableHeader']) {
  if (!Array.isArray(headers)) throw new Error('Missing MedBench headers');
  const names = headers.filter(h => h.column.endsWith('Dim') || ['overallScore', 'completionTokens'].includes(h.column));
  const fields = track.fields.filter(f => f.group === 'Dimension');
  const expected = ['Completion Tokens', 'Overall Score', ...fields.map(f =>
    track.genre === 4 ? f.name + '\n（' + atomicRules[f.source] + '）' : f.name)];
  const keys = ['completionTokens', 'overallScore', ...fields.map(f => f.source)];
  if (names.length !== keys.length || names.some((h, i) =>
    h.column !== keys[i] || h.columnName !== expected[i])) throw new Error('MedBench headers changed');
}

async function roster(track: Track, target: Period, selfTest = false) {
  const { version, genre } = track;
  const type = selfTest ? 2 : track.type;
  const label = selfTest ? 'Self-test Leaderboard' : track.label;
  const minimum = selfTest && version === 'v5' ? 71 : track.minimum;
  if (target.evaluationType.filter(t => t.value === type).length !== 1 ||
      !target.evaluationType.some(t => t.value === type && t.label === label))
    throw new Error('MedBench leaderboard type changed');
  const keys = ['overallScore', ...track.fields.map(f => f.source)];
  const items: Item[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  const pageSize = 100;
  for (let page = 1; page <= 20; page++) {
    const base = { page, pageSize, sourceType: 0, sortField: '', sort: '' };
    // The atomic tab posts only pagination, source and sort options.
    const body = genre === 4 ? base : { ...base, evaluationType: type, dimensionId: 0, genre, periodId: track.periodId };
    const { pageData: meta, list, tableHeader } = await request<Page>(listUrl(track), body);
    if (genre !== 1) checkHeaders(track, tableHeader);
    if (!meta || meta.page !== page || meta.pageSize !== pageSize || !Number.isSafeInteger(meta.count) ||
        meta.count < minimum || meta.count > 20 * pageSize || (total !== undefined && total !== meta.count) ||
        list.length !== Math.min(pageSize, meta.count - items.length))
      throw new Error('MedBench page count or coverage changed');
    total = meta.count;
    for (const item of list) {
      if (item.genre !== (genre === 4 ? undefined : genre) || item.isPublic !== 1 || item.status !== track.status)
        throw new Error('MedBench public roster changed');
      const model = item.modelName;
      if (typeof model !== 'string' || !model || model !== model.trim().replace(/\s+/g, ' ') ||
          ![1, 2].includes(item.sourceType)) throw new Error('Invalid MedBench participant');
      if (Object.keys(item.scores).length !== keys.length || !keys.every(key => Object.hasOwn(item.scores, key)))
        throw new Error('MedBench evaluation sets changed');
      for (const key of keys) score(item.scores[key]);
      // The v6 omni and language lists omit rank. The atomic tab supplies it.
      const rankOK = item.rank === undefined ? version === 'v6' && genre !== 4 : item.rank === items.length + 1;
      if (!rankOK ||
          (items.length && score(items[items.length - 1].scores.overallScore) < score(item.scores.overallScore)))
        throw new Error('MedBench rank changed');
      if (version === 'v6') {
        completionThousands(item);
        signedValues(genre, item.illusionScore);
      }
      date(item.evaluationAt);
      const release = date(item.releasedAt);
      if (version === 'v6') checkRelease(model, release);
      if (genre !== 1) {
        billions(item.parametersScale);
        // Overall scores and dimensions round independently to one decimal.
        // Check consistency, while storing the publisher's own overall score.
        const fields = track.fields.filter(f => f.group === 'Dimension');
        const mean = fields.reduce((sum, f) => sum + score(item.scores[f.source]), 0) / fields.length;
        if (Math.abs(mean - score(item.scores.overallScore)) > 0.100001)
          throw new Error('MedBench overall disagrees with the dimensions');
      }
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

function rankedRows(track: Track, items: Item[]): LeaderboardRow[] {
  const { version } = track;
  return items.map(item => {
    const metrics: Record<string, number> = {};
    for (const { source, key } of track.fields) metrics[key] = score(item.scores[source]);
    if (version === 'v6') metrics.completionThousands = completionThousands(item);
    const params = billions(item.parametersScale);
    // The 2024 self-test list has repeated names, even at the same size.
    const setting = version === 'v1' ? 'Self-test · ' + (params ? params + 'B · ' : '') + item.evaluationAt : undefined;
    return { model: item.modelName, score: score(item.scores.overallScore), metrics, setting, params,
      date: date(item.evaluationAt), reportedRelease: date(item.releasedAt), open: item.sourceType === 1,
      preserveSourceNumbers: true };
  });
}

function selfTests(track: Track, items: Item[], retrieved: string, resolve: (name: string) => string | undefined): MeasureTable {
  const { version } = track;
  const title = track.genre === 3 ? 'Omni-modal models' : 'Language models';
  const fields = [['overallScore', 'Overall score'], ...track.fields.map(f => [f.source, f.name])];
  const columns: MeasureColumn[] = fields.map(([, name]) => ({
    name, definition: name + ' on the MedBench ' + version + ' self-test leaderboard.', unit: 'score', better: 'higher', kind: 'score',
  }));
  if (version === 'v6') columns.push({ name: 'Completion tokens', definition: 'Reported run total in thousands.',
    unit: 'thousands', better: null, kind: 'stat' });
  return {
    key: 'self-test-' + version, title: 'Self-test submissions (' + version + ')', source: boardURL, retrieved,
    locator: title + ' · period ' + track.periodId + ' · Self-test Leaderboard',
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

function supportingTable(track: Track, items: Item[], retrieved: string, resolve: (name: string) => string | undefined,
  self = false): MeasureTable {
  const tab = track.genre === 1 ? 'Language models' : track.genre === 3 ? 'Omni-modal models' : 'Medical agents';
  const label = self ? 'Self-test Leaderboard' : 'Leaderboard';
  return {
    key: (self ? 'self-test' : 'leaderboard') + '-signed-v6',
    title: 'Signed values on the ' + (self ? 'self-test leaderboard' : 'main leaderboard') + ' (v6)',
    locator: tab + ' · period ' + track.periodId + ' · ' + label + ' · illusionScore',
    source: boardURL, retrieved, displayDecimals: 2,
    condition: 'MedBench prints these values next to individual scores. The source calls the field illusionScore.',
    note: 'MedBench gives no separate formula for this field. We keep the published score and show the signed value separately.',
    columns: signedColumns(track.genre, track.fields),
    ...(track.genre === 4 ? { descriptive: true } : {}),
    rows: items.map(item => {
      const model = resolve(item.modelName);
      const size = item.parametersScale;
      return { label: item.modelName, ...(model ? { model } : {}),
        setting: (size === 'N/A' ? '' : size + ' · ') + item.evaluationAt,
        values: signedValues(track.genre, item.illusionScore) };
    }),
  };
}

export function periodBoard(key: keyof typeof tracks, benchmark: string, headline: string, aliases: Record<string, string> = {}): Leaderboard {
  const track = tracks[key];
  const { version, genre } = track;
  const parts: Record<string, BoardPart> = {};
  for (const { key, source: _source, ...part } of track.fields) parts[key] = part;
  const board: Leaderboard = {
    benchmark, url: boardURL,
    feed: listUrl(track) + ' (periodId=' + track.periodId + ', evaluationType=' + track.type + ', genre=' + genre + ')',
    terms: 'Public MedBench leaderboard, Shanghai AI Laboratory and OpenCompass. https://medbench.opencompass.org.cn/',
    retainDatedRuns: true, headlineFromFeed: true, partsFromFeed: true,
    headline, parts, aliases, aliasesOnly: true,
    async fetch() { return rankedRows(track, await roster(track, await periodInfo(track))); },
  };
  if (version === 'v6') board.stats = {
    completionThousands: { name: 'Completion tokens', unit: 'thousands', note: 'Reported run total in thousands.' },
  };
  if (version !== 'v1') board.fetchWithTables = async (resolve, retrieved) => {
    const target = await periodInfo(track);
    const main = await roster(track, target);
    if (genre === 4) return { rows: rankedRows(track, main),
      tables: { [benchmark]: [supportingTable(track, main, retrieved, resolve)] } };
    const self = await roster(track, target, true);
    const runs = new Set(main.map(r => JSON.stringify([r.modelName, r.evaluationAt, score(r.scores.overallScore)])));
    if (self.some(r => runs.has(JSON.stringify([r.modelName, r.evaluationAt, score(r.scores.overallScore)]))))
      throw new Error('MedBench returned the same run in both tracks');
    const tables = [selfTests(track, self, retrieved, resolve)];
    if (version === 'v6') tables.push(
      supportingTable(track, main, retrieved, resolve),
      supportingTable(track, self, retrieved, resolve, true),
    );
    return { rows: rankedRows(track, main), tables: { [benchmark]: tables } };
  };
  return board;
}
