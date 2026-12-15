// The overall and BOOMLET tables have identical column names. Resolve each by
// its tab and retain only the overall BOOM rank as the leaderboard score.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchJson, slug } from '../lib/util.ts';
import { type GradioConfig, type GradioTableValue, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://datadog-boom.hf.space/config';
const sections = [
  ['Overall', []],
  ['By Domain', ['Application usage', 'Database', 'Infrastructure', 'Networking', 'Security']],
  ['By Metric Type', ['Count', 'Distribution', 'Gauge', 'Rate']],
  ['By Forecast Horizon', ['Long', 'Medium', 'Short']],
] as const;
const parts: Record<string, BoardPart> = {};
for (const [group, labels] of sections) {
  for (const name of labels) {
    for (const metric of ['CRPS','MASE']) {
      parts[slug(name) + metric] = { name, group: group.slice(3) + ' (' + metric + ')', unit: 'score', better: 'lower' };
    }
  }
}
const board: Leaderboard = {
  benchmark: 'boom-datadog', url: 'https://huggingface.co/spaces/Datadog/BOOM', feed, parts,
  terms: 'Datadog publishes BOOM in a public Apache-2.0 Hugging Face Space. The leaderboard configuration has no crawl restriction.',
  headline: 'The authors rank forecasting models by their overall rank across the full BOOM evaluation. A lower rank is better.',
  stats: {
    crps: { name: 'Continuous ranked probability score', unit: 'score', better: 'lower' },
    mase: { name: 'Mean absolute scaled error', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const cfg = await fetchJson<GradioConfig & { space_id: string }>(feed);
    if (cfg.space_id !== 'Datadog/BOOM') throw new Error('BOOM: wrong Space');
    const components = cfg.components ?? [];
    const rows = new Map<string, LeaderboardRow>();
    for (const [label, fields] of sections) {
      const index = components.findIndex((c) => c.type === 'tabitem' && String(c.props?.label).endsWith(label));
      const table = components[index + 1]?.props?.value as GradioTableValue | undefined;
      const columns = fields.length ? fields.flatMap((name) => [name + ' (CRPS)', name + ' (MASE)']) : ['CRPS', 'MASE', 'Rank'];
      if (index < 0 || table?.headers?.join('|') !== ['Type','Model',...columns].join('|')) throw new Error('BOOM: changed ' + label);
      const seen = new Set<string>();
      for (const [, html, ...values] of table.data) {
        const model = text(String(html)).replace(/\s*\(\s*code\s*\)$/, '');
        if (model === 'Seasonal_Naive') continue;
        const link = String(html).match(/href="(https?:\/\/[^"]+)"/)?.[1];
        if (seen.has(model) || values.length !== columns.length ||
            !values.every((v): v is number => typeof v === 'number' && v >= 0 && Number.isFinite(v))) throw new Error('BOOM: invalid ' + model);
        seen.add(model);
        if (!fields.length) {
          const [crps, mase, score] = values;
          rows.set(model, { model, score, link, metrics: { crps, mase } });
        } else {
          const metrics = rows.get(model)?.metrics;
          if (!metrics) throw new Error('BOOM: unknown ' + model);
          fields.forEach((key, i) => {
            metrics[slug(key) + 'CRPS'] = values[2 * i];
            metrics[slug(key) + 'MASE'] = values[2 * i + 1];
          });
        }
      }
      if (seen.size !== rows.size) throw new Error('BOOM: incomplete ' + label);
    }
    return verifyRows([...rows.values()], 22, 'BOOM');
  },
};
export default board;
