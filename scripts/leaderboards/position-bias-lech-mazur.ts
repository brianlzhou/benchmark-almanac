// Position Bias ranks judges by the percentage of decisive pairs where they reverse their choice after the order swap.
// On 2026-11-27 (commit c8e1b096) the author withdrew data/results/model_metrics.csv (55 models) from HEAD while
// keeping the 23-model subset in reports/summary.md (every model in summary.md was already in the 55-model CSV).
// Pin the CSV to parent commit df21f220 to preserve all 55 evaluated models, and merge any newer models published
// in live HEAD/reports/summary.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { LECH_MAZUR_ALIASES } from './nyt-connections-extended.ts';

const PINNED_CSV = 'https://raw.githubusercontent.com/lechmazur/position_bias/df21f22007d0b9dfc2b299054900be6e2a37d68b/data/results/model_metrics.csv';
const SUMMARY_MD = 'https://raw.githubusercontent.com/lechmazur/position_bias/HEAD/reports/summary.md';

function parseModelSlug(slug: string): { model: string; setting?: string } {
  const m = slug.match(/^(.+?)-(xhigh|high|medium|none|0K|adaptive|non-reasoning|reasoning|thinking)$/);
  if (!m) return { model: slug };
  // Keep "trinity-large-thinking" as the model name since Thinking is part of the model identity.
  if (slug === 'trinity-large-thinking') return { model: slug };
  const s = m[2];
  const setting = s === '0K' ? 'thinking 0K' : s === 'non-reasoning' ? 'non-reasoning' : s;
  return { model: m[1], setting };
}

function normKey(model: string, setting?: string): string {
  const m = model
    .toLowerCase()
    .replace(/^(baidu|bytedance|xiaomi|arcee|tencent)\s+/i, '')
    .replace(/(\d)\.0\b/g, '$1')
    .replace(/[^a-z0-9]/g, '');
  return `${m}|${(setting ?? '').toLowerCase()}`;
}

function parseSummaryRows(md: string): LeaderboardRow[] {
  const out: LeaderboardRow[] = [];
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*\d+\s*\|\s*([^|]+?)\s*\|\s*([\d.]+)%\s*\|\s*([\d.]+)%\s*\|\s*([+-]?[\d.]+)\s*pp\s*\|\s*([\d.]+)%\s*\|\s*([+-]?[\d.]+)\s*\|/);
    if (!m) continue;
    const rawName = m[1].replace(/\*\*/g, '').trim();
    const sm = rawName.match(/^(.+?)\s*\(([^()]+)\)$/);
    const model = sm ? sm[1].trim() : rawName;
    const setting = sm ? sm[2].trim().toLowerCase() : undefined;
    out.push({
      model,
      setting,
      score: Number(m[2]),
      metrics: {
        firstPick: Number(m[3]),
        firstLift: Number(m[4]),
        coverage: Number(m[5]),
        ratingBonus: Number(m[6]),
      },
    });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'position-bias-lech-mazur',
  stats: {
    firstPick: { name: 'First-shown pick', unit: '%', better: 'higher' },
    firstLift: { name: 'First lift', unit: 'score', better: 'higher' },
    coverage: { name: 'Decisive pair coverage', unit: '%', better: 'higher' },
    ratingBonus: { name: 'Rating bonus', unit: 'score', better: 'higher' },
  },
  url: 'https://github.com/lechmazur/position_bias',
  feed: PINNED_CSV,
  terms: 'The publisher displays results at https://github.com/lechmazur/position_bias. I could not verify reuse terms. The raw file host serves no robots.txt rules.',
  aliases: {
    ...LECH_MAZUR_ALIASES,
    'deepseek-v32-exp': 'deepseek-v3-2',
    'mistral-medium-2508': 'mistral-medium-3-1',
    'mistral-large-2512': 'mistral-large-3',
    'ernie-5': 'ernie-5-0',
    'grok-4.20-beta-0309': 'grok-4-20',
  },
  async fetch() {
    const records = parseCsv(await fetchText(PINNED_CSV));
    if (records.length < 36) throw new Error('Incomplete leaderboard');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of records) {
      const num = (col: string) => {
        const v = Number(r[col]);
        if (!r[col] || !Number.isFinite(v)) throw new Error('Invalid ' + col + ' for ' + r.model);
        return v;
      };
      const { model, setting } = parseModelSlug(r.model);
      seen.add(normKey(model, setting));
      rows.push({
        model,
        setting,
        score: num('order_flip') * 100,
        metrics: {
          firstPick: num('displayed_first_rate_prompt') * 100,
          firstLift: num('displayed_first_lift_prompt') * 100,
          coverage: num('decisive_pair') * 100,
          ratingBonus: num('first_position_rating_bonus'),
        },
      });
    }
    // Also merge any new models added to live reports/summary.md beyond the pinned 55-model CSV.
    const summaryRes = await fetch(SUMMARY_MD).catch(() => null);
    if (summaryRes?.ok) {
      for (const sr of parseSummaryRows(await summaryRes.text())) {
        if (seen.has(normKey(sr.model, sr.setting))) continue;
        // Skip Gemma 4 31B IT / Reasoning which correspond to gemma-4-31b-non-reasoning / gemma-4-31b-reasoning in the CSV.
        if (/^Gemma 4 31B\b/i.test(sr.model)) continue;
        seen.add(normKey(sr.model, sr.setting));
        rows.push(sr);
      }
    }
    return rows;
  },
};
export default board;
