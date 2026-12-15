// README, Fine-tuned on TEDBench (fold classifier), TEDBench test acc column.
// MiAE model sizes in the preceding table match the four fine-tuned Hugging Face model cards. Match both name and repository stem.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = "https://raw.githubusercontent.com/BorgwardtLab/TEDBench/HEAD/README.md";

const board: Leaderboard = {
  benchmark: "tedbench",
  url: "https://github.com/BorgwardtLab/TEDBench",
  feed,
  static: 'paper',
  terms: "The TEDBench authors publish their results in a public BSD-3-Clause repository.",
  headline: "Test accuracy for the fine-tuned fold classifiers on TEDBench. The separate CATH 4.4 transfer result does not contribute.",
  stats: {
    cath44: { name: "CATH 4.4 test accuracy", unit: "%", better: "higher", note: "Transfer evaluation on a separate dataset." },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(feed);
    const sizes = source.split('### Pretrained MiAE (feature extractor / fine-tuning starting point)')[1]?.split('###')[0];
    const [models] = markdownTables(sizes ?? '');
    if (models?.[0].join('|') !== 'Model|HF repo|Params' || models.length !== 5) {
      throw Error('Changed TEDBench model inventory');
    }
    const section = source.split('### Fine-tuned on TEDBench (fold classifier)')[1]?.split('###')[0];
    const [table] = markdownTables(section ?? '');
    if (table?.[0].join('|') !== 'Model|HF repo|TEDBench test acc|CATH 4.4 test acc') {
      throw Error('TEDBench evaluation header changed');
    }
    const rows = table.slice(1).map(([model, repo, score, cath]) => {
      if (!model.endsWith(' (ft)') || !/^TEDBench\/[\w-]+-ft$/.test(repo) ||
        ![score,cath].every(s => /^\d+(?:\.\d+)?$/.test(s))) throw Error('Unexpected fold classifier');
      const size = models.filter(([name, base]) => name + ' (ft)' === model && base + '-ft' === repo);
      if (size.length !== 1 || !/^\d+ M$/.test(size[0][2])) throw Error('Missing TEDBench size for ' + model);
      return { model, score: Number(score), params: parseInt(size[0][2], 10) / 1000, setting: 'Fine-tuned on TEDBench',
        link: 'https://huggingface.co/' + repo, metrics: { cath44: Number(cath) } };
    });
    return checkedRows(rows, 4, 'TEDBench');
  },
};
export default board;
