// HalluHard (EPFL / Google / ETH Zurich): multi-turn hallucination rate (%) across Legal, Research, Medical, and Coding.
// Reads the live leaderboard-data.js feed at halluhard.com (GitHub Pages) and applies script.js's exact overall rate aggregation.
// Lower hallucination rate is better (matching data/benchmarks.json better: 'lower').
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://halluhard.com/';
const FEED = 'https://halluhard.com/data/leaderboard-data.js';

const DOMAINS = [
  ['legal_cases', 'legal', 'Legal cases'],
  ['research_questions', 'research', 'Research questions'],
  ['medical_guidelines', 'medical', 'Medical guidelines'],
  ['coding', 'coding', 'Coding'],
] as const;

function extractConstJson<T>(js: string, name: string): T {
  const re = new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(js);
  if (!m) throw new Error(`HalluHard ${name} not found in leaderboard-data.js`);
  const start = m.index + m[0].length;
  let depth = 0;
  let inStr = false;
  let esc = false;
  let end = -1;
  for (let i = start; i < js.length; i++) {
    const ch = js[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') {
      inStr = true;
    } else if (ch === '{' || ch === '[') {
      depth++;
    } else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) throw new Error(`Unterminated JSON for HalluHard ${name}`);
  return JSON.parse(js.slice(start, end)) as T;
}

const board: Leaderboard = {
  benchmark: 'halluhard',
  url: URL,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the HalluHard authors at halluhard.com.',
  parts: Object.fromEntries(DOMAINS.map(([, k, label]) => [k, { name: label, group: 'Domain', better: 'lower' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const turnData = extractConstJson<Record<string, Record<string, Record<string, number>>>>(js, 'LEADERBOARD_DATA');
    const overallRates = extractConstJson<Record<string, Record<string, number>>>(js, 'OVERALL_RATES');
    const models = new Set<string>();
    for (const [dom] of DOMAINS) {
      for (const m of Object.keys(turnData[dom] ?? {})) models.add(m);
      for (const m of Object.keys(overallRates[dom] ?? {})) models.add(m);
    }
    const rows: LeaderboardRow[] = [];
    for (const rawModel of models) {
      const domainScores: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [dom, key] of DOMAINS) {
        const ov = overallRates[dom]?.[rawModel];
        const turns = turnData[dom]?.[rawModel];
        let rate: number | undefined;
        if (typeof ov === 'number' && Number.isFinite(ov) && !(ov === 0 && turns && Object.keys(turns).length > 0)) {
          rate = ov;
        } else if (turns) {
          const vals = Object.values(turns).filter((v) => typeof v === 'number' && Number.isFinite(v));
          if (vals.length) rate = vals.reduce((a, b) => a + b, 0) / vals.length;
        }
        if (rate !== undefined) {
          const rounded = Math.round(rate * 100) / 100;
          domainScores.push(rate);
          metrics[key] = rounded;
        }
      }
      // Keep only complete 4-domain evaluations for the headline average.
      if (domainScores.length !== DOMAINS.length) continue;
      let base = rawModel;
      const settingParts: string[] = [];
      if (/-websearch$/i.test(base)) {
        base = base.replace(/-websearch$/i, '');
        settingParts.push('web search');
      }
      if (/-medium$/i.test(base)) {
        base = base.replace(/-medium$/i, '');
        settingParts.push('medium reasoning');
      } else if (/-thinking$/i.test(base) && !/^kimi-k2-thinking$/i.test(base)) {
        base = base.replace(/-thinking$/i, '');
        settingParts.push('thinking');
      }
      const model = guardUndated(base);
      const score = Math.round((domainScores.reduce((a, b) => a + b, 0) / domainScores.length) * 100) / 100;
      rows.push({
        model,
        score,
        ...(settingParts.length ? { setting: settingParts.join(', ') } : {}),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`HalluHard returned too few complete 4-domain rows: ${rows.length}`);
    return rows;
  },
};

export default board;
