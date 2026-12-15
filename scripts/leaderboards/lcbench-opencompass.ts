// LCBench v0.1 contains 581 problems per language. LCDataset.load reserves the
// first five for training. Pass@1 is grouped by contest ID, including a repeated English ID.
// Keep OpenCompass's published scores separately from its example-level outcome counts.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const outcomes = ['pass', 'timeout', 'failed', 'wrong_answer'];
const languages = ['lcbench', 'en', 'cn'];
const fields = languages.flatMap(lang => outcomes.map(outcome => lang + '/' + outcome));
const names = ['Passed', 'Timed out', 'Failed', 'Wrong answer'];
const stats: Record<string, BoardStat> = {};
for (const [n, key] of fields.entries()) {
  stats[key] = { name: names[n % 4] + [' overall', ' in English', ' in Chinese'][Math.floor(n / 4)],
    unit: 'count', better: n % 4 === 0 ? 'higher' : 'lower' };
}
const header = ['model', 'lcbench/pass@1', 'en/pass@1', 'cn/pass@1', ...fields];
const board: Leaderboard = {
  benchmark: 'lcbench-opencompass',
  url: 'https://github.com/open-compass/opencompass/tree/main/opencompass/configs/datasets/LCBench',
  feed: 'https://raw.githubusercontent.com/open-compass/opencompass/main/opencompass/configs/datasets/LCBench/README.md',
  terms: 'OpenCompass publishes its LCBench scores, dataset loader and evaluation settings in its public repository.',
  headline: 'OpenCompass reports pass@1 across both languages. Each language has 576 test examples after the loader reserves five for training.',
  parts: { en: 'English pass@1', cn: 'Chinese pass@1' },
  stats,
  reference: ['turbomind', 'hf', 'lmdeploy'],
  async fetch() {
    const text = await fetchText(this.feed);
    if (!text.includes('# LCBench2023') || !text.includes('each with 581 questions')) throw new Error('Changed LCBench edition');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const [group, minimum] of [['Base', 32], ['Chat', 21]] as const) {
      const section = text.split('## ' + group + ' Models')[1]?.split(/^## /m)[0] ?? '';
      const [table] = markdownTables(section);
      if (table?.[0]?.join('|') !== header.join('|') || table.length <= minimum) throw new Error('Missing LCBench ' + group + ' results');
      for (const values of table.slice(1)) {
        const [label, score, en, cn, ...counts] = values;
        const match = label.match(/^(.+)-(turbomind|hf|lmdeploy)$/);
        if (!match || values.length !== header.length || seen.has(label) ||
            ![score, en, cn].every(s => /^\d+(?:\.\d+)?$/.test(s) && +s <= 100) ||
            !counts.every(v => /^\d+$/.test(v))) throw new Error('Invalid LCBench entry ' + label);
        seen.add(label);
        const metrics: Record<string, number> = { en: +en, cn: +cn };
        fields.forEach((key, n) => { metrics[key] = +counts[n]; });
        for (const lang of ['en', 'cn']) {
          if (outcomes.reduce((total, k) => total + metrics[lang + '/' + k], 0) !== 576) throw new Error('Partial LCBench test');
        }
        for (const k of outcomes) {
          if (metrics['lcbench/' + k] !== metrics['en/' + k] + metrics['cn/' + k]) throw new Error('LCBench count conflict');
        }
        // The generic catalog entries also name the chat or instruction-tuned weights.
        const base = ['llama-3-8b', 'llama-3-70b', 'qwen-14b', 'qwen1.5-72b'].includes(match[1]);
        if (base && group !== 'Base') throw new Error('Recheck LCBench checkpoint ' + label);
        const model = base ? match[1] + ' (base checkpoint)' : match[1];
        rows.push({ model, score: +score, harness: match[2], setting: group + ' models', metrics });
      }
    }
    return rows;
  },
};
export default board;
