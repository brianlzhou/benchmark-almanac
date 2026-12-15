// Shared readers for Thinking Machines lab blog tables (Inkling alignment and Interaction Models bar charts).
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { tables, num, text } from '../html.ts';

export const TM_TERMS = 'Public Thinking Machines research post results. Benchmark Almanac credits Thinking Machines and links the source.';

const INKLING_PAGES = [
  'https://thinkingmachines.ai/news/inkling-2-small/',
  'https://thinkingmachines.ai/news/inkling-2-mini/',
];

export async function tmInklingAlignmentRows(rowPrefix: string): Promise<LeaderboardRow[]> {
  const byModel = new Map<string, LeaderboardRow>();
  for (const url of INKLING_PAGES) {
    const all = tables(await fetchText(url));
    for (const t of all) {
      const target = t.find((r) => r[0]?.text.startsWith(rowPrefix));
      if (!target) continue;
      // Header row is either row 0 or row 1 (when row 0 is grouped "Open weights / Closed weights")
      const headerRow = t.find((r) => r.length === target.length && (r[0]?.text === 'Alignment' || r[0]?.text === ''));
      if (!headerRow) continue;
      for (let i = 1; i < target.length; i++) {
        const model = headerRow[i]?.text.trim();
        const score = num(target[i]?.text);
        if (model && score !== undefined && !byModel.has(model)) byModel.set(model, { model, score });
      }
    }
  }
  const rows = [...byModel.values()];
  if (!rows.length) throw new Error(`Thinking Machines row missing: ${rowPrefix}`);
  return rows;
}

export const TM_INTERACT_URL = 'https://thinkingmachines.ai/blog/interaction-models/';

export async function tmInteractionBarRows(benchName: string): Promise<LeaderboardRow[]> {
  const html = await fetchText(TM_INTERACT_URL);
  const marker = `<p class="interaction-benchmark-bars-benchmark"`;
  const start = html.indexOf(benchName, html.indexOf(marker));
  if (start < 0) throw new Error(`Benchmark ${benchName} missing in bar chart`);
  const nextRow = html.indexOf('<div class="interaction-benchmark-bars-row"', start);
  const endFig = html.indexOf('</figure>', start);
  const end = nextRow > start && nextRow < endFig ? nextRow : endFig;
  const slice = html.slice(start, end);
  const models = ['TML-interaction-small', 'GPT-realtime-2.0 (minimal)'];
  const vals = [...slice.matchAll(/class="[^"]*interaction-benchmark-bars-value[^"]*"[^>]*>([\s\S]*?)<\/span>/gi)]
    .map((m) => num(text(m[1])));
  const rows: LeaderboardRow[] = [];
  for (let i = 0; i < Math.min(models.length, vals.length); i++) {
    const score = vals[i];
    if (score === undefined) continue;
    const raw = models[i];
    const eff = raw.match(/\s*\((minimal|low|medium|high|xhigh)\)$/i);
    rows.push({
      model: eff ? raw.slice(0, eff.index).trim() : raw,
      setting: eff ? eff[1].toLowerCase() : undefined,
      score,
    });
  }
  if (!rows.length) throw new Error(`No scores parsed for ${benchName}`);
  return rows;
}
