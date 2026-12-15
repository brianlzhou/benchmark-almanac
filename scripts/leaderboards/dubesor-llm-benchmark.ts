// Dubesor LLM Benchmark: 83 prompts across reasoning, STEM, utility, tech/coding, and censorship/writing.
// The publisher permits the plain script path. Never follow a versioned query.
// Keep the main price and the comparison prices distinct even when the source differs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://dubesor.de/benchtable';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.-]5[- ]?(?:pro|flash)|gemini[- ]?2[.-]0[- ]?flash(?:[- ]?thinking(?:[- ]?experimental)?)?|gemini[- ]?2[.-]5[- ]?(?:pro|flash(?:[- ]?lite)?)(?:[- ]?thinking)?|claude[- ]?3[.-]5[- ]?sonnet|deepseek[- ]?(?:v3|r1|v2[.-]5)|grok[- ]?2|kimi[- ]?k2|mistral[- ]?large[- ]?2|deepseek[- ]?v4[- ]?(?:pro|flash))$/i;

const pct = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const cleaned = s.replace(/%/g, '').replace(',', '.').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
};

const num = (s: string | undefined): number | undefined => {
  if (!s || /^[-n/a]*$/i.test(s.trim())) return undefined;
  const n = Number(s.replace(/[$,]/g, '').trim());
  return Number.isFinite(n) ? n : undefined;
};

const board: Leaderboard = {
  benchmark: 'dubesor-llm-benchmark',
  url: PAGE,
  feed: 'https://dubesor.de/script.js',
  terms: "Dubesor's robots.txt permits crawling /benchtable and /script.js (Allow: /). Scores are credited to Dubesor.",
  aliases: {
    'Claude 3.5 Sonnet 20241022': 'claude-3-5-sonnet-october-2024',
    'Gemini 2.5 Pro Preview 03-25': 'gemini-2-5-pro-mar-2025',
    'Gemini 2.5 Pro Preview 05-06': 'gemini-2-5-pro-may-2025',
    'Gemini 2.5 Flash Preview 04-17': 'gemini-2-5-flash-apr-2025',
    'Gemini 2.5 Flash Preview 05-20': 'gemini-2-5-flash-may-2025',
    'Gemini 2.5 Flash Lite Preview 06-17': 'gemini-2-5-flash-lite-jun-2025',
  },
  parts: {
    reason: { name: 'Reasoning', group: 'Category' },
    stem: { name: 'STEM', group: 'Category' },
    utility: { name: 'Utility', group: 'Category' },
    tech: { name: 'Tech and coding', group: 'Category' },
    censor: { name: 'Uncensored / writing', group: 'Category' },
  },
  stats: {
    listedPrice: { name: 'Main price per million tokens', unit: 'usd-per-mtok', better: 'lower',
      note: 'The main table uses 20% input and 80% output at the time of testing. Comparison prices can differ.' },
    tokenPrice2080: { name: 'Price per million tokens, 20% input, 80% output', unit: 'usd-per-mtok', better: 'lower' },
    benchPrice2080: { name: 'Benchmark cost, 20% input, 80% output', unit: 'usd', better: 'lower' },
    costEfficiency2080: { name: 'Cost efficiency, 20% input, 80% output', unit: 'score', better: 'higher',
      note: 'The source expresses efficiency as a percentage with 50 at the median. Values can exceed 100.' },
    tokenPrice5050: { name: 'Price per million tokens, 50% input, 50% output', unit: 'usd-per-mtok', better: 'lower' },
    benchPrice5050: { name: 'Benchmark cost, 50% input, 50% output', unit: 'usd', better: 'lower' },
    costEfficiency5050: { name: 'Cost efficiency, 50% input, 50% output', unit: 'score', better: 'higher',
      note: 'The source expresses efficiency as a percentage with 50 at the median. Values can exceed 100.' },
    tokenPrice8020: { name: 'Price per million tokens, 80% input, 20% output', unit: 'usd-per-mtok', better: 'lower' },
    benchPrice8020: { name: 'Benchmark cost, 80% input, 20% output', unit: 'usd', better: 'lower' },
    costEfficiency8020: { name: 'Cost efficiency, 80% input, 20% output', unit: 'score', better: 'higher',
      note: 'The source expresses efficiency as a percentage with 50 at the median. Values can exceed 100.' },
    pass: { name: 'Pass count', unit: 'count', better: 'higher' },
    refine: { name: 'Refine count', unit: 'count' },
    fail: { name: 'Fail count', unit: 'count', better: 'lower' },
    refusal: { name: 'Refusal count', unit: 'count', better: 'lower' },
    verbosity: { name: 'Verbosity ratio', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    if (!html.includes('20% input 80%') || !html.includes('50%=median') || !html.includes('Cost Efficiency')) {
      throw Error('Review Dubesor price and efficiency units');
    }
    const scriptUrl = 'https://dubesor.de/script.js';
    const js = await fetchText(scriptUrl);
    const dataMatch = js.match(/const\s+modelData\s*=\s*`([\s\S]*?)`/);
    if (!dataMatch) throw new Error(`Dubesor modelData block not found in ${scriptUrl}`);
    // Each price table names the model and repeats its exact performance.
    // Normalize only case, whitespace and the page's footnote marker.
    const label = (s: string) => s.replace(/\s*†\s*$/, '').trim().toLowerCase();
    const price = (s: string) => {
      if (!/^\$\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s.slice(1)))) throw Error('Invalid Dubesor price');
      return Number(s.slice(1));
    };
    const comparison = new Map<string, { score: string; metrics: Record<string, number> }>();
    for (const [suffix, ratio] of [['', '2080'], ['5050', '5050'], ['8020', '8020']]) {
      const table = js.match(new RegExp('modelPricePerformance' + suffix + '\\s*=\\s*\x60([^\x60]+)\x60'));
      if (!table) throw Error('Missing Dubesor price comparison');
      const seen = new Set<string>();
      for (const line of table[1].trim().split(/\r?\n/)) {
        const r = line.split('\t');
        const k = label(r[0]);
        if (!k || seen.has(k) || r.length !== 5 || !/^\d+(?:\.\d+)?%$/.test(r[3]) ||
            !/^\d+(?:\.\d+)?%$/.test(r[4]) || !Number.isFinite(Number(r[4].slice(0, -1)))) {
          throw Error('Invalid Dubesor comparison row');
        }
        const match = comparison.get(k) ?? { score: r[3], metrics: {} as Record<string, number> };
        if (match.score !== r[3]) throw Error('Dubesor score varies between comparison tables');
        match.metrics['tokenPrice' + ratio] = price(r[1]);
        if (r[2]) match.metrics['benchPrice' + ratio] = price(r[2]);
        match.metrics['costEfficiency' + ratio] = Number(r[4].slice(0, -1));
        comparison.set(k, match);
        seen.add(k);
      }
      if (seen.size < 190 || seen.size !== comparison.size) throw Error('Incomplete Dubesor price comparison');
    }
    for (const entry of comparison.values()) {
      if (!['2080', '5050', '8020'].every(ratio => entry.metrics['costEfficiency' + ratio] !== undefined)) {
        throw Error('Different model sets in the Dubesor comparisons');
      }
    }
    const seen = new Set<string>();
    let joins = 0;
    const rows: LeaderboardRow[] = [];
    for (const rawLine of dataMatch[1].split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const cols = line.split('\t');
      if (cols.length < 12) continue;
      const rawModel = cols[0].replace(/\s*†\s*$/, '').trim();
      const score = pct(cols[1]);
      if (!rawModel || score === undefined) continue;
      let base = rawModel;
      let setting: string | undefined;
      if (/^Gemini 2\.5 Flash Preview (04-17|05-20) Thinking$/i.test(base)) {
        base = base.replace(/\s+Thinking$/i, '');
        setting = 'thinking';
      } else if (/^Gemini 2\.5 Pro Preview 03-25$/i.test(base)) {
        setting = 'preview';
      } else if (/^Gemini 2\.5 Pro Experimental 03-25$/i.test(base)) {
        setting = 'experimental';
      } else if (/^(?:GPT-5\.4|Qwen3-Max|DeepSeek V3\.[12])[- ]Thinking$/i.test(base)) {
        base = base.replace(/[- ]Thinking$/i, '');
        setting = 'thinking';
      } else if (/^o3-mini-high$/i.test(base)) {
        base = 'o3-mini';
        setting = 'high';
      }
      let model = base;
      if (/^gemini-1\.5-pro-exp-0801$/i.test(base)) {
        model = 'gemini-1.5-pro-exp-0801 (aug-2024 experimental)';
      } else if (UNDATED_FAMILY.test(base)) {
        model = `${base} (snapshot unspecified)`;
      }
      const metrics: Record<string, number> = {};
      const key = label(cols[0]);
      if (seen.has(key)) throw Error('Dubesor duplicate model');
      seen.add(key);
      if (cols[6] !== 'n/a' && cols[6] !== '') metrics.listedPrice = price(cols[6]);
      const match = comparison.get(key);
      if (match) {
        if (match.score !== cols[1]) throw Error('Conflicting Dubesor results');
        Object.assign(metrics, match.metrics);
        joins++;
      }
      const reason = pct(cols[7]);
      const stem = pct(cols[8]);
      const utility = pct(cols[9]);
      const tech = pct(cols[10]);
      const censor = pct(cols[11]);
      if (reason !== undefined) metrics.reason = reason;
      if (stem !== undefined) metrics.stem = stem;
      if (utility !== undefined) metrics.utility = utility;
      if (tech !== undefined) metrics.tech = tech;
      if (censor !== undefined) metrics.censor = censor;
      const pass = num(cols[2]);
      const refine = num(cols[3]);
      const fail = num(cols[4]);
      const refusal = num(cols[5]);
      const verbosity = num(cols[15]);
      if (pass !== undefined) metrics.pass = pass;
      if (refine !== undefined) metrics.refine = refine;
      if (fail !== undefined) metrics.fail = fail;
      if (refusal !== undefined) metrics.refusal = refusal;
      if (verbosity !== undefined) metrics.verbosity = verbosity;
      const openFlag = cols[12]?.trim();
      const paramsVal = num(cols[13]);
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(openFlag === '1' || openFlag === '0' ? { open: openFlag === '1' } : {}),
        ...(paramsVal !== undefined && paramsVal > 0 ? { params: paramsVal } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (joins < 180) throw Error('Dubesor model names changed');
    if (rows.length < 340) throw new Error(`Dubesor benchmark returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
