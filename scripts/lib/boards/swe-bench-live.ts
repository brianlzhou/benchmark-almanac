// The publisher loads one JSONL file for ten tabs. Each submission carries
// its own denominator. Dataset sizes and the tab's current size can differ.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { recordSet } from '../feed-fields.ts';

const site = 'https://swe-bench-live.github.io/';
const source = site + 'reports-0605.jsonl';
const minimum = { lite: 25, verified: 2, full: 4, ccpp: 17, csharp: 20, go: 24, java: 25, rust: 19, tsjs: 22, windows: 6 };
export type Track = keyof typeof minimum;
const tracks = Object.keys(minimum) as Track[];
type Report = Record<string, unknown>;
const fields = new Set(['name', 'set', 'date', 'total', 'resolved', 'applied', 'located', 'url', 'verified', 'logo']);

function requireReport(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('SWE-bench-Live: ' + reason);
}

function count(value: unknown, total: number) {
  if (Array.isArray(value)) {
    requireReport(value.every(id => typeof id === 'string' && id.trim()) && new Set(value).size === value.length,
      'invalid or duplicate task id');
    value = value.length;
  }
  requireReport(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= total,
    'missing or invalid task count');
  return value;
}

function submissionLink(value: unknown, track: Track): string {
  const prefix = /^https:\/\/github\.com\/SWE-bench-Live\/submission\/(?:tree|blob)\/main\/submissions\//;
  requireReport(typeof value === 'string' && prefix.test(value), 'unexpected submission link');
  const path = value.replace(prefix, '').split('/');
  requireReport(path.length >= 2 && path.every(s => /^[\w.+-]+$/.test(s) && s !== '.' && s !== '..'), 'unsafe submission path');
  const folder = { ccpp: 'c_cpp', csharp: 'cs', java: 'java', tsjs: 'js_ts', go: 'go', rust: 'rust' };
  const lang = folder[track as keyof typeof folder];
  requireReport(lang ? path[0] === 'multilang' && [lang, 'all_languages'].includes(path[1]) && path.length > 2 :
    path[0] === track, 'submission belongs to another tab');
  return value;
}

function participants(name: string) {
  const parts = name.split(' + ');
  requireReport(parts.length >= 2 && parts.every(s => s.trim() && s === s.trim()), 'invalid participant');
  const [agent, first, second] = parts;
  if (agent === 'Brokk') {
    // No primary model. Keep each component's effort attached to its label.
    requireReport(parts.length === 3 && first !== second, 'ambiguous Brokk entry');
    return { harness: agent, model: first + ' + ' + second, models: [first, second] };
  }
  const compound = agent === 'MIT-IBM Agent (BOAD)' && first === 'SWE-Agent';
  requireReport(parts.length === (compound ? 3 : 2), 'unreviewed participant roles');
  const last = parts.pop()!;
  const effort = / \((minimal|low|medium|high|xhigh|max)\)$/i.exec(last);
  const setting = last === 'GPT-5.2-Thinking-Medium' ? 'medium' : effort?.[1].toLowerCase();
  const model = effort ? last.slice(0, -effort[0].length) : last;
  return { harness: parts.join(' + '), model, setting };
}

export function submission(r: Report, track: Track): LeaderboardRow {
  requireReport(r && r.set === track && Object.keys(r).every(k => fields.has(k)), 'wrong tab or unfamiliar report schema');
  const { name, date, total, verified } = r;
  requireReport(typeof name === 'string' && !/[\x00-\x1f]|\s{2}/.test(name), 'missing or invalid name');
  requireReport(typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date, 'invalid report date');
  requireReport(typeof total === 'number' && Number.isSafeInteger(total) && total > 0, 'invalid denominator');
  const resolved = count(r.resolved, total);
  const metrics: Record<string, number> = { resolved, total };
  requireReport(('applied' in r) === ('located' in r), 'incomplete task counts');
  if ('applied' in r) {
    metrics.applied = count(r.applied, total);
    metrics.located = count(r.located, total);
  }
  requireReport(verified === undefined || typeof verified === 'boolean', 'invalid verification mark');
  return {
    ...participants(name), date, metrics,
    // Match the publisher's single rounding step, e.g. 108 / 267 = 40.4%.
    score: (resolved / total) * 100, preserveSourceNumbers: true,
    ...(verified === undefined ? {} : { verified }),
    ...('url' in r ? { link: submissionLink(r.url, track) } : {}),
  };
}

export function parseReports(text: string) {
  const groups = new Map(tracks.map(k => [k, [] as Report[]]));
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let r: Report;
    try { r = JSON.parse(line); }
    catch { throw new Error('SWE-bench-Live: malformed submission'); }
    const group = r && groups.get(r.set as Track);
    requireReport(group, 'missing or unknown tab');
    group.push(r);
  }
  return groups;
}

export function trackRows(reports: Report[], track: Track) {
  requireReport(reports.length >= minimum[track], 'incomplete ' + track + ' tab');
  const rows = reports.map(r => submission(r, track));
  const keys = rows.map(r => JSON.stringify([r.harness, r.model, r.setting]));
  requireReport(new Set(keys).size === keys.length, 'duplicate entry on ' + track);
  // Only the selected tab belongs in the field inventory, even for two rows.
  recordSet(reports);
  return rows;
}

// One snapshot per sync. Reject a moved feed instead of fetching an old file.
let pending: Promise<ReturnType<typeof parseReports>> | undefined;
async function load() {
  const script = await fetchText(site + 'leaderboard.js');
  const file = script.match(/fetch\(\x60([\w.-]+\.jsonl)[?\x60]/)?.[1];
  requireReport(file && site + file === source, 'publisher changed the leaderboard feed');
  return parseReports(await fetchText(source));
}

const common = {
  'Claude-4.5-Sonnet': 'claude-sonnet-4-5',
  'GPT-5.5': 'gpt-5-5',
  'Deepseek-v4-Pro': 'deepseek-v4-pro',
  'DeepSeek-V3.1-Terminus': 'deepseek-v3-1-terminus',
};
const multi = { ...common, 'Gemini3-Flash': 'gemini-3-flash', 'GPT5.2-Thinking': 'gpt-5-2' };
const opus = { 'Claude-4.6-Opus': 'claude-opus-4-6' };
const sol = { 'GPT-5.6-Sol': 'gpt-5-6-sol' };
const python = { 'Claude 3.7 Sonnet': 'claude-3-7-sonnet', 'GPT 4.1': 'gpt-4-1' };
const verified = { 'Claude-4.5-Sonnet': 'claude-sonnet-4-5', 'GPT5-Thinking': 'gpt-5' };
// These dated Lite mappings predate the other tabs. Do not infer the same
// GPT-4o snapshot for Full, or an undated DeepSeek snapshot for C# or Rust.
const flash = { 'Deepseek-v4.1-Flash': 'deepseek-v4-1-flash' };
const aliases: Record<Track, Record<string, string>> = {
  lite: { ...python, ...verified, ...opus, ...sol, ...flash, 'Claude-4.8-Opus': 'claude-opus-4-8',
    'DeepSeek V3': 'deepseek-v3-mar-2025', 'GPT 4o': 'gpt-4o-mar-2025', 'GPT-5.5': 'gpt-5-5',
    'Qwen3-Coder-480B-A35B': 'qwen3-coder-480b-a35b' },
  verified, full: python, ccpp: multi, csharp: multi,
  go: { ...multi, ...opus, ...flash, 'Qwen 3.8-27B': 'qwen-3-8-27b', 'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'Claude-4.5-Haiku': 'claude-haiku-4-5', 'Gemini-3.6-flash': 'gemini-3-6-flash', 'Claude-4.6-Sonnet': 'claude-sonnet-4-6' },
  java: { ...multi, ...opus, ...sol, ...flash },
  rust: { ...multi, ...opus }, tsjs: { ...multi, ...opus, ...sol },
  windows: { ...common, 'Gemini-3-Flash': 'gemini-3-flash', 'GPT-5.2-Thinking-Medium': 'gpt-5-2' },
};

export function liveBoard(track: Track): Leaderboard {
  return {
    benchmark: 'swe-bench-live' + (track === 'lite' ? '' : '-' + track),
    url: site + '#leaderboard-' + track, feed: source,
    terms: 'The project publishes the submission file on GitHub Pages. Microsoft licenses the benchmark code under MIT.',
    harnesses: 'system', showUnlistedHarness: true, retainDatedRuns: 'submissions', aliasesOnly: true, aliases: aliases[track],
    verified: 'The maintainers ran the submission or checked it manually. The Verified tab names a task set.',
    headline: 'Percentage of tasks resolved out of the total reported for that submission.',
    stats: {
      resolved: { name: 'Resolved tasks', unit: 'count' }, total: { name: 'Total tasks', unit: 'count' },
      applied: { name: 'Applied', unit: 'count' }, located: { name: 'Located', unit: 'count' },
    },
    async fetch() {
      const reports = await (pending ??= load().catch(error => { pending = undefined; throw error; }));
      return trackRows(reports.get(track)!, track);
    },
  };
}
