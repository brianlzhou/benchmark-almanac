// Tables 7–13 report the full benchmark. The main tables omit some models and settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

const feed = 'https://arxiv.org/html/2507.21773v1';
const cognitive = ['M-P', 'M-R', 'M-E', 'M-T', 'U-I', 'U-S', 'U-V', 'I-D', 'I-N', 'I-P', 'I-S', 'I-G'];
const domains = ['PP', 'Aqua', 'GS', 'TCH', 'Fore', 'AST'];
const generation = ['G-QA', 'G-PS', 'G-CA', 'Generation overall'];

function modelLabel(raw: string) {
  // Table 6 names the Mistral checkpoint. The API rows do not identify dated snapshots.
  if (raw === 'Mistral-7B-Instruct') return 'Mistral-7B-Instruct-v0.1';
  if (raw === 'Claude-3.5-Sonnet') return raw + ' (snapshot unspecified)';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'agrieval-harbin', static: 'paper',
  url: 'https://arxiv.org/abs/2507.21773v1', feed,
  terms: 'The paper and license are at https://arxiv.org/abs/2507.21773v1',
  // Table 6 links these exact checkpoints. Keep Baichuan's Base and Chat results separate.
  aliases: {
    'Baichuan2-13B-Base': 'baichuan2-13b',
    'Baichuan2-7B-Base': 'baichuan-2-7b',
    'Phi-3.5-Mini-Instruct': 'phi-3-5-mini',
  },
  headline: 'Multiple-choice accuracy comes from the Overall column of Tables 8, 10 and 12. Six few-shot totals differ in Table 9. Table 13 reports zero-shot generation separately.',
  parts: Object.fromEntries([
    ...cognitive.map(name => [name, { name, group: 'Cognitive task' }]),
    ...domains.map(name => [name, { name, group: 'Domain' }]),
    ...generation.map(name => [name, { name, group: 'Generation', unit: 'score', note: 'ROUGE-L on a 0 to 1 scale.' }]),
  ]),
  async fetch(): Promise<LeaderboardRow[]> {
    const article = await checkedArticle(feed, '8636dcaafe7ab7c3c7ff4516764bd0956964a01ea3b336cedf94cd72a2c2b68d');
    const tables = publishedTables(article);
    function table(n: number, headers: number, count: number) {
      const found = tables.filter(t => t.anchor === 'A7.T' + n);
      if (found.length !== 1 || found[0].rows.length !== count + headers) throw new Error('AgriEval table ' + n);
      const rows = found[0].rows;
      const values = new Map(rows.slice(headers).map(row => [row[0].toLowerCase(), row]));
      if (values.size !== count) throw new Error('Duplicate AgriEval model in table ' + n);
      return { labels: rows[headers - 1].slice(1, -1), values };
    }
    const generated = table(13, 1, 51);
    const rows: LeaderboardRow[] = [];
    for (const [setting, n, count] of [['Zero-shot', 8, 51], ['Few-shot', 10, 48], ['Chain of thought', 12, 44]] as const) {
      const domain = table(n, 1, count);
      const tasks = table(n - 1, 2, count);
      // The two few-shot tables order three pairs differently. Join by printed name.
      // Table 9 also changes the order of cognitive columns, so use its own header.
      for (const [key, row] of domain.values) {
        const metrics: Record<string, number> = {};
        function add(labels: string[], cells?: string[]) {
          if (!cells) throw new Error('Missing AgriEval supplement for ' + key);
          labels.forEach((name, i) => {
            const value = cells[i + 1];
            if (!/^\d+\.\d+$/.test(value) || name in metrics) throw new Error('Invalid AgriEval cell ' + name);
            metrics[name] = Number(value);
          });
        }
        add(tasks.labels, tasks.values.get(key));
        add(domain.labels, row);
        if (n === 8) add(generation, generated.values.get(key));
        const total = row.at(-1)?.match(/^(\d+\.\d+)(?: [↑↓])?$/);
        if (!total) throw new Error('Missing AgriEval total for ' + key);
        rows.push({ model: modelLabel(row[0]), setting, score: Number(total[1]), metrics });
      }
    }
    return rows;
  },
};
export default board;
