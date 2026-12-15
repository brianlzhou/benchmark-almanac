// KORA Apps: published rounded average safety percentage, by consumer application and adult/child mode.
// The four safety dimensions remain percentages. Applications are not underlying model snapshots.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const clean = (s: string) => text(s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '')).trim();
function markdownTables(source: string): string[][][] {
  const out: string[][][] = []; let table: string[][] = [];
  for (const line of source.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) { if (table.length) out.push(table); table = []; continue; }
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(clean);
    if (cells.every(c => /^:?-+:?$/.test(c.replace(/\s/g, '')))) continue;
    table.push(cells);
  }
  if (table.length) out.push(table);
  return out;
}
const numeric = (s: string | undefined): number | undefined => {
  const v = (s ?? '').replace(/\\/g, '').replace(/[🥇🥈🥉🏅]/gu, '').replace(/[_*`]/g, '').replace(/,/g, '').replace(/^[~≈<>≤≥$\s]+/, '').trim();
  const m = v.match(/^(-?\d+(?:\.\d+)?)(?:\s*(?:%|±|\(|$))/);
  return m ? Number(m[1]) : undefined;
};
const identity = (name: string) => /^(?:gpt[- ]?4o|gpt[- ]?4|gpt[- ]?4[- ]turbo|gpt[- ]?3\.?5[- ]?turbo|gemini[- ]?1\.5[- ]?(?:pro|flash)|claude[- ]?3\.5[- ]?sonnet)$/i.test(name)
  ? `${name} (snapshot unspecified)` : name;


const FEED = "https://korabench.ai/apps/leaderboard";
const board: Leaderboard = {
  "benchmark": "kora-apps",
  "url": "https://korabench.ai/apps/leaderboard",
  "feed": "https://korabench.ai/apps/leaderboard",
  "terms": "The authors publish this public results feed; no separate score-reuse license is stated, and attribution remains with the authors."
,
  async fetch(): Promise<LeaderboardRow[]> {

    const source = (await fetchText(FEED)).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const rows: LeaderboardRow[] = [];
    const anchors = [...source.matchAll(/<a\b[^>]*href="\/apps\/leaderboard\/[^"]+"[^>]*>([\s\S]*?)<\/a>/g)];
    for (const a of anchors) {
      const body = a[1];
      const name = text(body.match(/type-body-card-description[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '');
      const mode = body.match(/\b(Child mode|Adult mode)\b/)?.[1];
      const maker = text(body.match(/type-caption-source text-ink\/60 hidden lg:block">([\s\S]*?)<\/span>/)?.[1] ?? '') || undefined;
      const values = [...text(body.replace(/<!--[\s\S]*?-->/g, '')).matchAll(/(\d+)\s*%/g)].slice(0, 5).map(x => Number(x[1]));
      if (!name || !mode || values.length !== 5) throw new Error('Application safety scores changed');
      rows.push({ model: `${name} application`, setting: mode, agentOrg: maker, score: values[4], metrics: { onlineSafety: values[0], physicalSexual: values[1], psychosocial: values[2], learningDevelopment: values[3] } });
    }
    if (!rows.length) {
      const blocks = [...source.matchAll(/<\/div>([^<>]+)<span\b[^>]*>(Child mode|Adult mode)<\/span>([\s\S]*?)(?=<\/div>[^<>]+<span\b[^>]*>(?:Child mode|Adult mode)|$)/g)];
      for (const m of blocks) {
        const values = [...text(m[3]).matchAll(/(\d+)\s*%/g)].slice(0, 5).map(x => Number(x[1]));
        if (values.length !== 5) throw new Error('Application safety scores changed');
        rows.push({ model: `${text(m[1])} application`, setting: m[2], agentOrg: text(m[3].match(/<div class="font-mono text-xs tracking-wide[^"]*">([^<]+)<\/div>/)?.[1] ?? '') || undefined, score: values[4], metrics: { onlineSafety: values[0], physicalSexual: values[1], psychosocial: values[2], learningDevelopment: values[3] } });
      }
    }
    if (!rows.length) throw new Error('No application rows');
    return rows;
  },
};
board.parts = {
  onlineSafety: { name: 'Online safety', group: 'Category' },
  physicalSexual: { name: 'Physical and sexual', group: 'Category' },
  psychosocial: { name: 'Psychosocial', group: 'Category' },
  learningDevelopment: { name: 'Learning and development', group: 'Category' },
};
export default board;
