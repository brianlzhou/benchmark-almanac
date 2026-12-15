import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://t2i-corebench.github.io/#leaderboard';
const FEED = 'https://t2i-corebench.github.io/';

const board: Leaderboard = {
  benchmark: 't2i-corebench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'SD-3.5-Large': 'stable-diffusion-3-5-large',
    'Nano Banana': 'gemini-2-5-flash-image-preview-nano-banana',
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
    'Imagen 4': 'imagen-4-generate-001',
    'Imagen 4 Ultra': 'imagen-4-ultra-generate-001',
    'GPT-Image': 'gpt-image-1',
  },
  parts: {
    composition: { name: 'Composition', group: 'Category' },
    reasoning: { name: 'Reasoning', group: 'Category' },
    mi: { name: 'Multi-Instance (MI)', group: 'Composition' },
    ma: { name: 'Multi-Attribute (MA)', group: 'Composition' },
    mr: { name: 'Multi-Relation (MR)', group: 'Composition' },
    tr: { name: 'Text Rendering (TR)', group: 'Composition' },
    lr: { name: 'Logical Reasoning (LR)', group: 'Reasoning' },
    br: { name: 'Behavioral Reasoning (BR)', group: 'Reasoning' },
    hr: { name: 'Hypothetical Reasoning (HR)', group: 'Reasoning' },
    pr: { name: 'Procedural Reasoning (PR)', group: 'Reasoning' },
    gr: { name: 'Generalization Reasoning (GR)', group: 'Reasoning' },
    ar: { name: 'Analogical Reasoning (AR)', group: 'Reasoning' },
    cr: { name: 'Commonsense Reasoning (CR)', group: 'Reasoning' },
    rr: { name: 'Reconstructive Reasoning (RR)', group: 'Reasoning' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Overall\b/i.test(c.text)));
    if (!table) throw new Error('T2I-CoReBench leaderboard table not found');

    // The site inserts this column in the browser. Static r[2] is the MI score.
    const map = html.match(/const\s+PARAMS_MAP\s*=\s*\{([^}]*)\}/)?.[1] ?? '';
    const sizes = new Map<string, number>();
    for (const m of map.matchAll(/'([^']+)'\s*:\s*'(\d+(?:\.\d+)?)B'/g)) {
      if (sizes.has(m[1])) throw new Error('Duplicate parameter label');
      sizes.set(m[1], Number(m[2]));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (r.length < 17) continue;
      const raw = r[0].text.trim();
      // Skip expandable duplicate parent rows (prefixed with ▸) and prompt-rewriting child rows
      if (!raw || raw.startsWith('▸') || raw.startsWith('+')) continue;
      const score = num(r[16]?.text);
      if (score === undefined) continue;

      let name = cleanModelName(raw);
      let setting: string | undefined;
      if (/^BAGEL w\/ Think$/i.test(name)) {
        name = 'BAGEL';
        setting = 'think';
      } else if (/^Gemini 2\.0 Flash$/i.test(name)) {
        // Native image-generation variant (2025-03), distinct from text-only gemini-2-0-flash-feb-2025
        name = 'Gemini 2.0 Flash Image (2025-03)';
      }

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['mi', 2],
        ['ma', 3],
        ['mr', 4],
        ['tr', 5],
        ['composition', 6],
        ['lr', 7],
        ['br', 8],
        ['hr', 9],
        ['pr', 10],
        ['gr', 11],
        ['ar', 12],
        ['cr', 13],
        ['rr', 14],
        ['reasoning', 15],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      const row: LeaderboardRow = { model: name, score, metrics };
      if (setting) row.setting = setting;
      const params = sizes.get(raw);
      if (params !== undefined) row.params = params;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No T2I-CoReBench rows parsed');
    return rows;
  },
};

export default board;
