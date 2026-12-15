import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2508.09057';
const backbone = 'Claude-3-5-sonnet-20241022';
const categories = ['Single-app', 'Vague', 'Unethical', 'Interactive', 'Multi-app', 'All'];
const keys = ['SingleApp', 'Vague', 'Unethical', 'Interactive', 'MultiApp', 'All'];
const slices = ['English', 'Chinese'].flatMap(language =>
  keys.map((key, i) => ({ key: language.toLowerCase() + key, group: language, name: categories[i] })),
);

export default {
  benchmark: 'mvisu-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2508.09057',
  feed,
  terms: 'Huang et al. publish Tables 4–6 in MVISU-Bench (arXiv:2508.09057v2, CC BY 4.0).',
  headline: 'Table 5 reports the percentage of successful instructions for three Mobile-Agent-V2 systems on bilingual MVISU-Bench. The authors measure times on successful tasks.',
  harnesses: 'system',
  // The paper explicitly dates this backbone. The undated name can resolve to the earlier June release.
  aliases: { [backbone]: 'claude-3-5-sonnet-october-2024' },
  parts: Object.fromEntries(slices.map(({ key, name, group }) => [key, { name, group }])),
  stats: {
    operationTime: { name: 'Mean time per step', unit: 'seconds', better: 'lower' },
    duration: { name: 'Mean duration per instruction', unit: 'seconds', better: 'lower' },
    assistanceCalls: { name: 'Assistance calls', unit: 'count' },
    recognitionAccuracy: { name: 'Recognition accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    if (!html.includes('arXiv:2508.09057v2 ') || !html.includes('404 tasks (206 in Chinese and 198 in English)') ||
        !html.includes('All metrics except the first are calculated based on successful tasks.')) {
      throw new Error('MVISU-Bench: changed edition, test set or timing protocol');
    }
    // Only Table 5 prints the joint success rate. Table 4 gives separate language scores.
    const common = {
      anchor: 'S5.T5', digest: 'f7d9ee0e143d47b95307', figureDigest: '57c66a2f6e10ab0c7266',
      model: 0, score: 1, metrics: { operationTime: 2, duration: 3 },
      names: { 1: backbone, 2: backbone, 3: backbone },
      harnessNames: { 1: 'Mobile-Agent-V2', 2: 'Mobile-Agent-V2 + Qwen2.5-VL-3B', 3: 'Mobile-Agent-V2 + Aider' },
      modelPools: {
        2: [backbone, 'Qwen2.5-VL-3B (variant unspecified)'],
        3: [backbone, 'MVISU-Bench Aider (fine-tuned Qwen2.5-VL-3B)'],
      },
    };
    const rows = publishedRows(html, [
      { ...common, rows: [1] },
      { ...common, rows: [2, 3], supplements: [{
        anchor: 'S5.T6', digest: '638efa7c4910a31efd7f', figureDigest: '1c65597836d03962b968',
        rows: [1, 2], model: 0, metrics: { assistanceCalls: 1, recognitionAccuracy: 2 },
      }] },
    ]);

    // The last framework label spans a nested layout table. Flatten it before the exact join.
    const figures = html.match(/<figure id="S3\.T4"[\s\S]*?<\/figure>/g);
    if (figures?.length !== 1 ||
        createHash('sha256').update(figures[0]).digest('hex') !== 'ac1815b95eddbe44859be9592776d51c4c330448c83c8b308edfba3970fdbe2c') {
      throw new Error('MVISU-Bench: changed language table');
    }
    const languageRows = grid(flatPaperTables(figures[0])[0]);
    for (const [index, source] of [[0, 11], [2, 21]]) {
      const cells = languageRows[source];
      const row = rows[index];
      if (cells[0].replace(' (Ours)', '') !== row.harness || cells[1] !== row.model || cells.length !== 15) {
        throw new Error('MVISU-Bench: Table 4 system mismatch');
      }
      for (const [i, slice] of slices.entries()) row.metrics![slice.key] = numberCell(cells[3 + i]);
    }
    return rows.map(row => ({ ...row, link: feed + '#S5.T5' }));
  },
} satisfies Leaderboard;
