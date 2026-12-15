// RealmPathology (micro1). micro1's benchmark report pages are static Webflow HTML with the results as
// plain tables. This page's main results table gives per model the reasoning effort, the mean rubric score
// (0 to 1) with its 95% interval, best of 3, pass@3, perfect runs and tasks won. Mean, the table's sort
// order and the report's headline, is the score, as a percent. The effort cell ("max, via OpenRouter",
// "max, task denied") gives the setting. The 95% CI (metrics.ciLow, ciHigh), Best of 3 (bestOf3) and Pass@3
// (passAt3) are kept as percents, read through micro1Rows' optional metric columns. Other micro1 importers use micro1Rows (results tables) or
// micro1Data (the leaderboard card data inline on every report page) from this file. RealmPathology opts
// in to the separate Reasoning tokens (k) table, converted to reasoningTokens without setting output tokens.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral, num, tables, text } from '../lib/html.ts';

export const MICRO1_TERMS =
  'Static report page on micro1.ai; robots.txt allows all paths, and the legal center lists no website terms of use (only privacy, cookie, candidate and referral terms).';

/** Names on micro1 boards that the resolver cannot place. */
export const MICRO1_ALIASES: Record<string, string> = {
  'Muse Wonder 1.0': 'muse-wonder',
};

/**
 * Rows from the first table on a micro1 report page whose header has a "Model" column and the score column
 * `scoreHead`. Scores below 1 are read as fractions and given as percents. An "Effort" column, when present,
 * gives the setting ("default" gives none). `metricHeads` (optional) maps other column headers to metrics
 * keys, scaled like the score; a key "ci" reads a "0.742 to 0.817" or "[0.469, 0.548]" cell as ciLow and ciHigh.
 */
function parseMicro1Rows(html: string, page: string, scoreHead: string, metricHeads?: Record<string, string>, reasoningTokens = false): LeaderboardRow[] {
  const all = tables(html);
  const t = all.find((rows) => rows[0]?.[0]?.text === 'Model' && rows[0].some((c) => c.text === scoreHead));
  if (!t) throw new Error(`no results table with a ${scoreHead} column on ${page}`);
  const head = t[0].map((c) => c.text);
  const iScore = head.indexOf(scoreHead);
  const iEffort = head.indexOf('Effort');
  const clean = (s: string) => s.replace(/[\s*†‡]+$/u, '').trim();
  const usage = new Map<string, number>();
  const timing = new Map<string, Record<string, number>>();
  if (reasoningTokens) for (const table of all) {
    const modelAt = table[0]?.findIndex((c) => c.text === 'Model') ?? -1;
    const tokensAt = table[0]?.findIndex((c) => /^Reasoning tokens(?: \(k\))?$/i.test(c.text)) ?? -1;
    if (modelAt < 0 || tokensAt < 0) continue;
    const multiplier = /\(k\)/i.test(table[0][tokensAt].text) ? 1000 : 1;
    for (const row of table.slice(1)) {
      const name = clean(row[modelAt]?.text ?? '');
      const value = num(row[tokensAt]?.text);
      if (name && value !== undefined) usage.set(name, value * multiplier);
      const details: Record<string, number> = {};
      for (const [header, key] of [['Turns', 'turns'], ['Minutes', 'minutes']] as const) {
        const at = table[0].findIndex(c => c.text === header);
        const v = at < 0 ? undefined : num(row[at]?.text);
        if (v !== undefined) details[key] = v;
      }
      if (name && Object.keys(details).length) timing.set(name, details);
    }
  }
  const rows: LeaderboardRow[] = [];
  for (const r of t.slice(1)) {
    // footnote marks after the name: "Gemini 4 Argon*", "Muse Spark 1.3 †"
    const model = r[0]?.text.replace(/[\s*†‡]+$/u, '').trim();
    const cell = r[iScore]?.text ?? '';
    let score = num(cell);
    if (!model || score === undefined) continue;
    const scale = !cell.includes('%') && score <= 1 ? 100 : 1;
    if (scale !== 1) score = Number((score * scale).toFixed(2));
    const effort = iEffort >= 0 ? r[iEffort]?.text.split(',')[0].trim().toLowerCase() : undefined;
    const metrics: Record<string, number> = {};
    if (usage.has(model)) metrics.reasoningTokens = usage.get(model)!;
    if (timing.has(model)) Object.assign(metrics, timing.get(model));
    for (const [h, key] of Object.entries(metricHeads ?? {})) {
      const c = r[head.indexOf(h)]?.text ?? '';
      const f = (x: string) => Number((Number(x) * (c.includes('%') ? 1 : scale)).toFixed(2));
      // "0.742 to 0.817", "0.742–0.817" or "[0.469, 0.548]"
      const ci = c.match(/(-?[\d.]+)\s*(?:to|–|-|,)\s*(-?[\d.]+)/);
      if (key === 'ci' && ci) Object.assign(metrics, { ciLow: f(ci[1]), ciHigh: f(ci[2]) });
      else if (key !== 'ci' && num(c) !== undefined) metrics[key] = f(String(num(c)));
    }
    rows.push({ model, score, setting: effort && effort !== 'default' ? effort : undefined, ...(Object.keys(metrics).length ? { metrics } : {}) });
  }
  if (!rows.length) throw new Error(`no rows in the results table on ${page}`);
  return rows;
}

export async function micro1Rows(page: string, scoreHead: string, metricHeads?: Record<string, string>, reasoningTokens = false): Promise<LeaderboardRow[]> {
  return parseMicro1Rows(await fetchText(page), page, scoreHead, metricHeads, reasoningTokens);
}

interface Micro1Data {
  defaultTab?: string;
  tabs: { id: string; rows: { name: string; score: number }[] }[];
}

/**
 * Rows from the leaderboard card on a micro1 report page. Each page sets window.benchmarks_data["<key>"]
 * in an inline script, a literal with one or more tabs of { name, score } rows (scores 0 to 100), read here
 * as data, never run. Pages also carry other boards' cards, so the key must be the one the page's own
 * leaderboard element names (data-benchmark-id). The default tab is the card's headline; `tab` overrides it.
 */
function parseMicro1Bars(block: string): { name: string; score: number }[] {
  const out: { name: string; score: number }[] = [];
  const chunks = block.split(/<div class="flex h-\[17px\] w-full items-center justify-between gap-2"/).slice(1);
  for (const chunk of chunks) {
    const nameRaw = chunk.match(/<span class="body-m m-0 truncate[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1];
    const scoreRaw = chunk.match(/<span class="body-m m-0 shrink-0[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1];
    const name = text(nameRaw ?? '').trim();
    const score = num(text(scoreRaw ?? ''));
    if (name && score !== undefined) out.push({ name, score });
  }
  return out;
}

export async function micro1Data(page: string, key: string, tab?: string): Promise<LeaderboardRow[]> {
  const html = await fetchText(page);
  let rawRows: { name: string; score: number }[] | undefined;

  // Legacy Webflow pages embed window.benchmarks_data["<key>"] inline.
  const marker = `window.benchmarks_data["${key}"] =`;
  const at = html.indexOf(marker);
  if (at >= 0 && html.includes(`data-benchmark-id="${key}"`)) {
    const data = jsLiteral<Micro1Data>(html, html.indexOf('{', at));
    const want = tab ?? data.defaultTab;
    const t = data.tabs.find((x) => x.id === want) ?? (data.tabs.length === 1 ? data.tabs[0] : undefined);
    if (!t?.rows?.length) throw new Error(`no rows in tab ${want} for ${key}`);
    rawRows = t.rows;
  } else {
    // Astro SSR pages render leaderboard tabs as data-mlb-panel or data-bench-metric-panel, or a single data-score-bars block.
    const panelRe = /data-(?:mlb|bench-metric)-panel="([^"]+)"/g;
    const matches = [...html.matchAll(panelRe)];
    if (matches.length) {
      const panels = matches.map((m, i) => {
        const start = m.index!;
        const nextPanel = matches[i + 1]?.index ?? html.length;
        const nextSec = html.indexOf('</section>', start);
        const end = Math.min(nextPanel, nextSec > start ? nextSec : html.length);
        return { id: m[1], block: html.slice(start, end) };
      });
      const aliases = tab === 'best' ? ['best', 'best3', 'best-at-3'] : tab ? [tab] : [];
      const chosen = tab ? panels.find((p) => aliases.includes(p.id)) : panels[0];
      if (!chosen) throw new Error(`no panel ${tab} for ${key} on ${page}`);
      rawRows = parseMicro1Bars(chosen.block);
    } else {
      const sbAt = html.indexOf('data-score-bars');
      if (sbAt >= 0) {
        const nextSec = html.indexOf('</section>', sbAt);
        rawRows = parseMicro1Bars(html.slice(sbAt, nextSec > sbAt ? nextSec : sbAt + 120000));
      }
    }
  }

  if (!rawRows?.length) throw new Error(`no leaderboard ${key} on ${page}`);

  // The report chart carries intervals for the original evaluated models only.
  let reportSrc = html;
  if (key === 'mission-report' && !html.includes('MODELS=[{n:')) {
    const jsPath = html.match(/<script[^>]+src="([^"]*\/mission-report\/mrb\.js)"/)?.[1];
    if (jsPath) reportSrc = await fetchText(new URL(jsPath, page).href);
  }
  const reportAt = key === 'mission-report' ? reportSrc.indexOf('MODELS=[{n:') : -1;
  const report = reportAt < 0 ? [] : jsLiteral<{ n: string; mean: number; lo: number; hi: number }[]>(reportSrc.slice(reportAt).replace(/:\.(\d)/g, ':0.$1'), reportSrc.slice(reportAt).indexOf('['));
  return rawRows
    .map((r) => ({ model: r.name.replace(/[\s*†‡]+$/u, '').trim(), score: r.score, ...(key === 'mission-report' ? { trials: 3 } : {}), ...(() => {
      const details = report.find(x => x.n === r.name && x.mean === r.score);
      return details ? { low: details.lo, high: details.hi } : {};
    })() }))
    .filter((r) => r.model && typeof r.score === 'number');
}

const PAGE = 'https://www.micro1.ai/benchmark/realm-pathology';

const board: Leaderboard = {
  benchmark: 'realmpathology',
  url: PAGE,
  feed: `${PAGE} (static HTML results table, Mean)`,
  terms: MICRO1_TERMS,
  aliases: MICRO1_ALIASES,
  parts: {
    extraction: { name: 'Extraction', group: 'Skill' },
    classification: { name: 'Classification', group: 'Skill' },
    interpretation: { name: 'Interpretation', group: 'Skill' },
    management: { name: 'Management', group: 'Skill' },
    communication: { name: 'Communication', group: 'Skill' },
    inReport: { name: 'In the report', group: 'Criterion type' },
    outsideKnowledge: { name: 'Needs outside knowledge', group: 'Criterion type' },
    numeric: { name: 'Numeric', group: 'Criterion type' },
    textual: { name: 'Textual', group: 'Criterion type' },
  },
  stats: {
    reasoningTokens: { name: 'Reasoning tokens', unit: 'tokens' },
    turns: { name: 'Turns', unit: 'count' },
    toolCalls: { name: 'Tool calls', unit: 'count' },
    minutes: { name: 'Minutes', unit: 'minutes', better: 'lower' },
    bestOf3: { name: 'Best of 3', unit: '%', better: 'higher' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher' },
    perfect: { name: 'Perfect runs', unit: '%', better: 'higher' },
    tasksWon: { name: 'Tasks won', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const rows = parseMicro1Rows(html, PAGE, 'Mean', {
      '95% CI': 'ci',
      'Best of 3': 'bestOf3',
      'Pass@3': 'passAt3',
      Perfect: 'perfect',
      'Tasks won': 'tasksWon',
    }, true);
    const clean = (s: string) => s.replace(/[\s*†‡]+$/u, '').trim();
    const byModel = new Map(rows.map((r) => [r.model, r]));
    const extraTables: { match: (head: string[]) => boolean; cols: [RegExp, string, boolean][] }[] = [
      {
        match: (h) => h.includes('Extraction') && h.includes('Communication'),
        cols: [
          [/^Extraction$/i, 'extraction', true],
          [/^Classification$/i, 'classification', true],
          [/^Interpretation$/i, 'interpretation', true],
          [/^Management$/i, 'management', true],
          [/^Communication$/i, 'communication', true],
        ],
      },
      {
        match: (h) => h.some((x) => /^In the report\b/i.test(x)) && h.some((x) => /^Numeric\b/i.test(x)),
        cols: [
          [/^In the report\b/i, 'inReport', true],
          [/^Needs outside knowledge\b/i, 'outsideKnowledge', true],
          [/^Numeric\b/i, 'numeric', true],
          [/^Textual\b/i, 'textual', true],
        ],
      },
      {
        match: (h) => h.includes('Tool calls') && h.includes('Turns'),
        cols: [[/^Tool calls$/i, 'toolCalls', false]],
      },
    ];
    for (const t of tables(html)) {
      const head = t[0]?.map((c) => c.text) ?? [];
      if (head[0] !== 'Model') continue;
      for (const spec of extraTables) {
        if (!spec.match(head)) continue;
        const indices = spec.cols.map(([re, key, pct]) => [head.findIndex((h) => re.test(h)), key, pct] as const);
        for (const r of t.slice(1)) {
          const row = byModel.get(clean(r[0]?.text ?? ''));
          if (!row) continue;
          const metrics = (row.metrics ??= {});
          for (const [idx, key, pct] of indices) {
            if (idx < 0) continue;
            const cell = r[idx]?.text ?? '';
            const v = num(cell);
            if (v === undefined) continue;
            metrics[key] = pct && !cell.includes('%') && v <= 1 ? Number((v * 100).toFixed(2)) : v;
          }
        }
      }
    }
    return rows;
  },
};
export default board;
