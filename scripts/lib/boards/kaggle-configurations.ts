import { isDeepStrictEqual } from 'node:util';

// Kaggle's configured runs have two identities. A second effort for the same model
// can add a row, but it cannot stand in for another model or the previous effort.
interface Value {
  value: number;
  hasConfidenceInterval: boolean;
  confidenceInterval?: number;
  hasUnevenConfidenceInterval: boolean;
  unevenConfidenceInterval?: { minus: number; plus: number };
}
export interface Cell {
  benchmarkTaskName: string;
  benchmarkTaskSlug: string;
  taskVersion: number;
  taskVersionNullable?: number;
  hasTaskVersion: boolean;
  resultType: string;
  displayType: string;
  result: {
    hasNumericResult: boolean;
    hasBooleanResult: boolean;
    numericResult?: Value;
    numericResultNullable?: Value;
    resultCase: string;
    hasEvaluationDate: boolean;
    evaluationDate: string;
  };
}
interface Entry {
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName: string;
  modelVersionConfigNameNullable: string;
  modelVersionConfigSlug: string;
  modelVersionConfigSlugNullable: string;
  hasModelVersionConfigName: boolean;
  hasModelVersionConfigSlug: boolean;
  candidateClass: string;
  agentName?: string;
  agentSlug?: string;
  harnessName?: string;
  harnessSlug?: string;
  taskResults: Cell[];
}

export function requireKaggle(value: unknown, reason: string): asserts value {
  if (!value) throw new Error('Kaggle: ' + reason);
}

export function configuredRows(data: unknown, minimum: number) {
  const { rows, nextPageToken } = data as { rows: Entry[]; nextPageToken?: string };
  requireKaggle(Array.isArray(rows) && !nextPageToken, 'missing rows or unexpected pagination');
  const names = new Map<string, string>(), slugs = new Map<string, string>();
  const configs = new Set<string>(), labels = new Set<string>();
  const out = rows.map(r => {
    const model = r.modelVersionName.trim(), slug = r.modelVersionSlug.trim();
    const config = r.modelVersionConfigSlug.trim(), label = r.modelVersionConfigName.trim();
    requireKaggle(model && slug && config && label && r.candidateClass === 'modelVersionConfig' &&
      !r.agentName && !r.agentSlug && !r.harnessName && !r.harnessSlug &&
      r.hasModelVersionConfigSlug && r.hasModelVersionConfigName &&
      r.modelVersionConfigNameNullable === label && r.modelVersionConfigSlugNullable === config &&
      label.startsWith(model + ' ') && label.slice(model.length + 1).trim() === label.slice(model.length + 1), 'ambiguous model configuration');
    const key = model.toLowerCase();
    requireKaggle((names.get(key) ?? slug) === slug && (slugs.get(slug) ?? key) === key &&
      !labels.has(label.toLowerCase()) && !configs.has(config), 'duplicate or conflicting identity');
    names.set(key, slug);
    slugs.set(slug, key);
    labels.add(label.toLowerCase());
    configs.add(config);
    const cells = new Map(r.taskResults.map(c => [c.benchmarkTaskName, c]));
    requireKaggle(cells.size === r.taskResults.length, 'duplicate result column');
    return { model, setting: label.slice(model.length + 1), config, cells };
  });
  requireKaggle(names.size >= minimum, 'too few distinct model versions');
  return out;
}

export function numberAt(cell: Cell | undefined, slug: string, display: string) {
  requireKaggle(cell && cell.displayType === display && cell.benchmarkTaskSlug === slug &&
    (slug ? cell.resultType === 'metric' && !cell.hasTaskVersion && cell.taskVersion === 0 :
      cell.resultType === 'task' && cell.hasTaskVersion && cell.taskVersion === cell.taskVersionNullable &&
      Number.isInteger(cell.taskVersion) && cell.taskVersion > 0), 'unexpected column or version');
  const r = cell.result;
  const n = r.numericResultNullable;
  requireKaggle(r.resultCase === 'numericResult' && r.hasNumericResult && !r.hasBooleanResult &&
    n && Number.isFinite(n.value) && isDeepStrictEqual(n, r.numericResult) && r.hasEvaluationDate &&
    /^\d{4}-\d\d-\d\dT/.test(r.evaluationDate) && Number.isFinite(Date.parse(r.evaluationDate)) &&
    new Date(r.evaluationDate).toISOString().slice(0, 10) === r.evaluationDate.slice(0, 10), 'invalid score or date');
  return { ...n, date: r.evaluationDate.slice(0, 10) };
}

interface RunCell {
  hasTaskVersion: boolean;
  taskVersion: number;
  result: {
    resultCase: string;
    hasEvaluationDate: boolean;
    evaluationDate?: string;
    hasNumericResult: boolean;
    numericResult?: Value;
    numericResultNullable?: Value;
    hasBooleanResult: boolean;
    booleanResult?: boolean;
    booleanResultNullable?: boolean;
    hasNumericResultPrivate?: boolean;
    hasNumericResultPublic?: boolean;
    customAdditionalResults?: unknown[];
  };
}

// The review board pairs its overall with six Boolean results. The Elo board
// publishes four numeric metrics. Neither board can discard a partial run.
export function checkKaggleRun(cells: Iterable<RunCell>, overall?: RunCell) {
  let day: string | undefined;
  for (const cell of cells) {
    const r = cell.result, stamp = r.evaluationDate;
    requireKaggle(r.hasEvaluationDate === true && typeof stamp === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(stamp) && Number.isFinite(Date.parse(stamp)) &&
      new Date(stamp).toISOString().slice(0, 19) === stamp.slice(0, 19), 'invalid UTC evaluation date');
    day ??= stamp.slice(0, 10);
    requireKaggle(day === stamp.slice(0, 10), 'mixed evaluation dates');
    requireKaggle(cell.hasTaskVersion === !!overall && Number.isInteger(cell.taskVersion) &&
      !r.hasNumericResultPrivate && !r.hasNumericResultPublic && !r.customAdditionalResults?.length,
      'unexpected task version or additional result');
    if (overall && cell !== overall) {
      requireKaggle(r.resultCase === 'booleanResult' && r.hasBooleanResult === true && r.hasNumericResult === false &&
        typeof r.booleanResult === 'boolean' && r.booleanResult === r.booleanResultNullable &&
        r.numericResult == null && r.numericResultNullable == null, 'partial or invalid Boolean grade');
    } else {
      const n = r.numericResult;
      requireKaggle(r.resultCase === 'numericResult' && r.hasNumericResult === true && r.hasBooleanResult === false &&
        r.booleanResultNullable == null && !r.booleanResult && n && Number.isFinite(n.value) &&
        isDeepStrictEqual(n, r.numericResultNullable) && n.hasConfidenceInterval === false &&
        typeof n.hasUnevenConfidenceInterval === 'boolean' && n.hasUnevenConfidenceInterval === !!n.unevenConfidenceInterval &&
        (!overall || !n.hasUnevenConfidenceInterval), 'partial or invalid numeric result');
    }
  }
}
