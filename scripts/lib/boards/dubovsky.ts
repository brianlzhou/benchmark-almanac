import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export type DubovskyRun = {
  rank: number;
  model: string;
  publisher: string;
  modelId: string | null;
  runtime: { en: string };
  parameters: { en: string } | null;
  requirements: { en: { kind: string; text: string }[] } | null;
  evaluation: { en: { playability: string; note: string } };
  demo: string | null;
  originalBlend?: { url: string; bytes: number };
  additionalDemos: { url: string }[];
  followUpPromptCount: number | null;
  provenance: { generatedAt: string | null; testedAt: string | null; promptVersion: string | null; runType: string | null };
  modelSource: { modelRevision: string } | null;
};
export type DubovskyFeed = {
  schemaVersion: number;
  benchmark: string;
  url: { en: string };
  prompt: { original: string; originalLanguage: string };
  methodology: { en: string };
  runs: DubovskyRun[];
  refinedRuns?: { rank: null; model: string; demo: string | null }[];
};

const versions = {
  gta: ['4a02186b52796131', 'd74cfab3e3060686', 'gta-original-en', 24],
  bungalow: ['5b34e77b4ace0117', '1a9333a6497ba58e', 'bungalow-master-en-v1', 2],
} as const;

export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('Dubovsky Labs: ' + reason);
}
export function digest(s: string) {
  return createHash('sha256').update(s).digest('hex').slice(0, 16);
}
function day(s: string | null) {
  if (s === null) return;
  check(/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s, 'invalid date');
  return s;
}
function link(url: string | null) {
  if (url === null) return;
  check(typeof url === 'string' && url.startsWith('https://dubovskylabs.com/') && !/[\s\\]/.test(url), 'unexpected demo URL');
  return url;
}

// These two boards use the same data schema but different evaluation rules.
// Keep the unranked refinements and the alternative demos outside the main results.
export function dubovskyRows(data: DubovskyFeed, edition: keyof typeof versions,
  detail: (run: DubovskyRun, row: LeaderboardRow, metrics: Record<string, number>, settings: string[]) => void) {
  const [prompt, method, version, minimum] = versions[edition];
  check(data?.schemaVersion === 1 && data.benchmark === edition &&
    data.url?.en === 'https://dubovskylabs.com/' + edition + '-benchmark/', 'wrong board or schema');
  check(data.prompt?.originalLanguage === 'en' && digest(data.prompt.original) === prompt &&
    digest(data.methodology.en) === method, 'changed assignment or evaluation');
  check(Array.isArray(data.runs) && data.runs.length >= minimum, 'incomplete ranking');
  check(!data.refinedRuns || (Array.isArray(data.refinedRuns) && data.refinedRuns.every((r) => r.rank === null)), 'ranked refinement');
  const demos = new Set((data.refinedRuns ?? []).map((r) => r.demo).filter(Boolean));
  const names = new Set((data.refinedRuns ?? []).map((r) => r.model));
  for (const r of data.runs) for (const demo of r.additionalDemos) demos.add(demo.url);
  const ranks = new Set<number>();
  return data.runs.map((r) => {
    check(Number.isInteger(r.rank) && r.rank >= 1 && r.rank <= data.runs.length && !ranks.has(r.rank), 'missing or duplicate rank');
    ranks.add(r.rank);
    check(typeof r.model === 'string' && r.model.trim() && !names.has(r.model) && !(r.demo && demos.has(r.demo)), 'duplicate or unranked output');
    check(typeof r.publisher === 'string' && r.publisher.trim(), 'missing publisher');
    check(r.modelId === null || (typeof r.modelId === 'string' && r.modelId.trim()), 'invalid model identity');
    names.add(r.model);
    if (r.demo) demos.add(r.demo);
    const { generatedAt, testedAt, promptVersion, runType } = r.provenance;
    const generated = day(generatedAt), tested = day(testedAt);
    check(!tested || !generated || tested >= generated, 'inconsistent dates');
    check((runType === null) === (promptVersion === null), 'partial run protocol');
    check(promptVersion === null || promptVersion === version, 'unknown prompt version');
    check(runType === null || runType === 'one-shot' || runType === 'multi-prompt', 'unknown run type');
    const settings: string[] = [];
    if (runType) settings.push(runType);
    if (promptVersion) settings.push(promptVersion);
    if (generated && tested && generated !== tested) settings.push('generated ' + generated);
    const type = r.runtime.en;
    check(['Closed', 'Unknown', 'Open-weight', 'Open-weight, Q2', 'Open-weight (OpenRouter)'].includes(type), 'unknown runtime');
    const row: LeaderboardRow = { model: r.model, score: r.rank, date: tested ?? generated, link: link(r.demo) };
    if (type !== 'Unknown') row.open = type.startsWith('Open-weight');
    const size = r.parameters?.en;
    if (size && size !== '—') {
      const match = /^(\d+(?:\.\d+)?)(B|T)$/.exec(size);
      check(match && Number.isFinite(Number(match[1])) && Number(match[1]) > 0, 'unexpected parameter count');
      row.params = Number(match[1]) * (match[2] === 'T' ? 1000 : 1);
    }
    const metrics: Record<string, number> = {};
    // This field counts the follow-up records displayed under the row. A zero
    // does not imply that the model completed the assignment in one prompt.
    const count = r.followUpPromptCount;
    if (count !== null) {
      check(Number.isSafeInteger(count) && count >= 0, 'invalid follow-up count');
      metrics.followUpRecords = count;
    }
    detail(r, row, metrics, settings);
    if (settings.length) row.setting = settings.join(', ');
    if (Object.keys(metrics).length) row.metrics = metrics;
    return row;
  });
}
