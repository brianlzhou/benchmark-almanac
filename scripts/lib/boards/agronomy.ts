import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { markdownTables } from './github-markdown.ts';

const common = ['Model Name', 'Overall Score', 'Access', 'Date Tested', 'Price ($/Mtok)'];
export const fbnColumns = [
  'Community Questions Fbn', 'Crop Management', 'Image Disease', 'Image Pest', 'Image Weed',
  'Nutrient Management', 'Pest Management', 'Soil And Water', 'V1 Benchmark Questions',
];

// Keep the configuration labels that distinguish runs of the same model.
const variants: Record<string, [string, string]> = {
  'openai/gpt-6.2-astra-pro': ['gpt-6-2-astra', 'pro'],
  'openai/gpt-5.6-terra-pro': ['gpt-5-6-terra', 'pro'],
  'google/gemini-3.1-pro-preview-customtools': ['gemini-3-1-pro', 'preview, custom tools'],
  'google/gemini-3.1-flash-lite-preview': ['gemini-3-1-flash-lite', 'preview'],
};
export const agronomyAliases = Object.fromEntries(Object.entries(variants).map(([name, [id]]) => [name, id]));

function percentage(cell: string): number {
  if (!/^\d+(?:\.\d+)?%$/.test(cell) || parseFloat(cell) > 100) throw new Error('Invalid agronomy percentage');
  return parseFloat(cell);
}

// The final count follows the last pipe and has no heading. In v3 its denominator depends on image input.
// Only the earlier edition ranks models by the fraction correct.
export function agronomyRows(source: string, edition: 'fbn' | 'v3'): LeaderboardRow[] {
  const v3 = edition === 'v3';
  if (v3) {
    const sections = ['Core text, 10%', 'Label Facts, 20%', 'Extension Numbers, 25%', 'Image Identification, 15%', 'Field Photos, 30%'];
    if (!sections.every(label => source.includes('**' + label + '**')))
      throw new Error('Changed agronomy section weights');
  }
  const expected = [...common, ...(v3 ? ['Image Input'] : fbnColumns)];
  const tables = markdownTables(source).filter(t => t[0]?.[1] === 'Overall Score');
  if (tables.length !== 1 || tables[0][0].join('|') !== expected.join('|'))
    throw new Error('Missing or changed agronomy leaderboard');
  const rows = tables[0].slice(1);
  if (v3 ? rows.length < 140 : rows.length !== 110) throw new Error('Incomplete agronomy leaderboard');
  const names = new Set<string>();
  return rows.map(row => {
    const [model, total, access, date, price] = row;
    const count = /^\((\d+)\/(\d+)\)$/.exec(row[expected.length]);
    if (!model || names.has(model) || row.length !== expected.length + 1 || !count)
      throw new Error('Invalid or duplicate agronomy row');
    names.add(model);
    if (!['Open Source', 'Proprietary', 'Unknown'].includes(access) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date)
      throw new Error('Invalid agronomy access or date');
    const score = percentage(total);
    const correct = Number(count[1]), asked = Number(count[2]);
    const metrics: Record<string, number> = { correct, asked };
    if (price !== 'N/A') {
      if (!/^\$\d+(?:\.\d+)?$/.test(price)) throw new Error('Invalid agronomy token price');
      metrics.usdPerMillionTokens = Number(price.slice(1));
    }
    if (correct > asked) throw new Error('Invalid agronomy answer count');
    if (v3) {
      const image = row[5];
      if (!['Yes', 'No'].includes(image) || asked !== (image === 'Yes' ? 1597 : 1028) || date < '2026-12-01')
        throw new Error('Unexpected v3 agronomy question set');
      metrics.imageInput = Number(image === 'Yes');
    } else {
      if (asked !== 425 || Math.abs(100 * correct / asked - score) > 0.005)
        throw new Error('Agronomy text score disagrees with the correct answer count');
      for (const [index, column] of fbnColumns.entries()) {
        const cell = row[common.length + index];
        if (cell === 'N/A' && column.startsWith('Image ')) continue;
        metrics[column] = percentage(cell);
      }
    }
    const setting = variants[model]?.[1];
    return { model, score, ...(setting ? { setting } : {}), ...(access === 'Unknown' ? {} : { open: access === 'Open Source' }), date, metrics };
  });
}

export const agronomyStats = {
  usdPerMillionTokens: { name: 'Price per million tokens', unit: 'usd-per-mtok' },
  correct: { name: 'Correct answers', unit: 'count' },
  asked: { name: 'Questions asked', unit: 'count' },
};
