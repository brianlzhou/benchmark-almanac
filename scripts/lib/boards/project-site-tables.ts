// Project sites with static HTML and multi-row headings. Fail on a changed or ambiguous table
// instead of reading the next numeric column (or a different track) as the headline.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { type Cell, tables } from '../html.ts';
import { guardW4Snapshot } from './lb-w4-hf-util.ts';
import { guardSnapshot } from './lb-w4-weba-util.ts';

const normalized = (s: string) => s.replace(/&uarr;/gi, '↑').replace(/&darr;/gi, '↓').replace(/&rarr;/gi, '→').replace(/\s+/g, '').toLowerCase();

export function siteTable(html: string, ...heads: string[]): Cell[][] {
  const matches = tables(html.replace(/<!--[\s\S]*?-->/g, '')).filter((t) =>
    heads.every((h, i) => t[i] && normalized(t[i].map((c) => c.text).join('|')) === normalized(h)),
  );
  if (matches.length !== 1 || matches[0].length <= heads.length)
    throw new Error('Expected one populated results table with headings ' + heads.join(' / '));
  return matches[0].slice(heads.length);
}

export function value(s: string): number {
  const raw = s.trim().replace(/−/g, '-');
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?$/.test(raw)) throw new Error('Invalid score: ' + s);
  const v = Number(raw.replace(/[,%]/g, ''));
  if (!Number.isFinite(v)) throw new Error('Nonfinite score');
  return v;
}

export function fields(keys: string[], cells: Cell[]): Record<string, number> {
  if (keys.length !== cells.length) throw new Error('Results row changed width');
  const metrics: Record<string, number> = {};
  keys.forEach((key, i) => {
    if (!/^(?:[-–—]+|N\/A|)$/.test(cells[i].text)) metrics[key] = value(cells[i].text);
  });
  return metrics;
}

export function checked(rows: LeaderboardRow[], min = -Infinity, max = Infinity): LeaderboardRow[] {
  if (!rows.length) throw new Error('No overall scores');
  const seen = new Set<string>();
  return rows.map((r) => {
    const model = guardW4Snapshot(guardSnapshot(r.model));
    const key = JSON.stringify([model, r.setting, r.harness, r.date]);
    if (!model || seen.has(key) || !Number.isFinite(r.score) || r.score < min || r.score > max)
      throw new Error('Invalid or duplicate overall score for ' + key);
    if (Object.values(r.metrics ?? {}).some((v) => !Number.isFinite(v))) throw new Error('Invalid metric for ' + key);
    seen.add(key);
    return { ...r, model };
  });
}
