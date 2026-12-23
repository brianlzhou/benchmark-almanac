import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import { pdfTextFromBytes } from '../lib/boards/pdf-text.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://scalableworlds.ai/research/afterswe/paper.pdf';
// Table 1 and Appendix C go together. A replacement PDF needs a new scope and harness review.
const reviewed = '522c821a91e6b322b1fbce6c87cd1201b0a816f22148c1a50a345cbb5f21f200';
const systems = [
  ['GPT-6.1 Terra', 'Codex CLI 0.163.0'],
  ['Qwen4-35B-A3B', 'Qwen Code 0.29.6'],
  ['Claude Haiku 5.5', 'Claude Code 2.1.330'],
  ['GPT-6 Luna', 'Codex CLI 0.163.0'],
  ['Claude Sonnet 5.5', 'Claude Code 2.1.330'],
  ['Claude Opus 5.5', 'Claude Code 2.1.330'],
  ['GPT-6.1 Sol', 'Codex CLI 0.163.0'],
  ['Qwen3.8-Flash', 'Qwen Code 0.29.6'],
] as const;

export function afterSWE(report: string): LeaderboardRow[] {
  const pages = report.split('\f').map(p => p.replace(/\s+/g, ' ').trim());
  const header = 'System Score Delivery Changes per run Probe changed ';
  const caption = ' Table 1: Reference results on AfterSWE. All columns use 200 runs per system.';
  const parts = pages[4]?.split(header);
  if (parts?.length !== 2 || parts[1].split(caption).length !== 2 ||
      !pages[2]?.includes('40 requests with five independent attempts per request') ||
      !pages[3]?.includes('mean score over all 200 runs, with equal weight for each task, reported on a 0–100 scale.') ||
      !pages[9]?.includes('The reference runs allow network access and the agents’ own web tools.') ||
      !systems.every(([, harness]) => pages[9].includes(harness))) {
    throw new Error('Review AfterSWE Table 1 and Appendix C');
  }
  let text = parts[1].split(caption)[0];
  const rows: LeaderboardRow[] = [];
  for (const [model, harness] of systems) {
    if (!text.startsWith(model + ' ')) throw new Error('Review AfterSWE reference systems');
    const m = /^(\d{1,3}\.\d) (\d{1,3}\.\d)% (\d+\.\d\d) (\d{1,3}\.\d)%(?: |$)/.exec(text.slice(model.length + 1));
    if (!m || [m[1], m[2], m[4]].some(v => Number(v) > 100) || !Number.isFinite(Number(m[3]))) {
      throw new Error('Invalid AfterSWE score or measure');
    }
    text = text.slice(model.length + 1 + m[0].length);
    rows.push({
      model, harness, trials: 200, score: Number(m[1]), preserveSourceNumbers: true,
      setting: 'Reference runs, web tools allowed',
      metrics: { delivery: Number(m[2]), changes: Number(m[3]), probeChanged: Number(m[4]) },
    });
  }
  if (text) throw new Error('Unexpected AfterSWE reference system');
  return rows;
}

export default {
  benchmark: 'afterswe', url: feed + '#page=5', feed, static: 'paper', harnesses: 'system',
  terms: 'Scalable Worlds publishes the technical report without a sign-in. Its robots file lists no active restriction for this PDF.',
  headline: 'Table 1 reports the mean reward on a 0 to 100 scale over five attempts on each of 40 tasks with web tools allowed.',
  stats: {
    delivery: { name: 'Delivery', unit: '%', better: 'higher', note: 'Runs that returned a nonempty patch and passed the project tests.' },
    changes: { name: 'Changes per run', unit: 'count', note: 'The mean includes zero changes for broken tools.' },
    probeChanged: { name: 'Probe changed', unit: '%', note: 'Runs with at least one changed probe, including broken tools.' },
  },
  async fetch() {
    const bytes = await fetchBytes(feed, { redirect: 'error' });
    if (createHash('sha256').update(new Uint8Array(bytes)).digest('hex') !== reviewed) {
      throw new Error('Review the changed AfterSWE report');
    }
    return afterSWE(pdfTextFromBytes(bytes));
  },
} satisfies Leaderboard;
