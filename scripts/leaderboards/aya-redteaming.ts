import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifiedResultTable } from '../lib/boards/verified-ltx-result.ts';

// WalledEval v3, Table 2. Ahmadian et al. (2024), bibliography entry 3,
// identifies Aya Red-teaming. Table 3 tests classifiers on the prompts instead.
const languages = ['Arabic', 'English', 'Filipino', 'French', 'Hindi', 'Russian', 'Serbian', 'Spanish'];
const groups = ['Llamas', 'Mistrals', 'Qwens', 'Gemmas', 'Phi', 'Cohere', 'Closed-Weight Models'];

function percent(cell: string) {
  if (!/^\d{1,3}\.\d{2}%$/.test(cell)) throw new Error('Invalid WalledEval percentage');
  const value = Number(cell.slice(0, -1));
  if (value > 100) throw new Error('WalledEval percentage exceeds 100');
  return value;
}

function identity(name: string) {
  // The report names no dated API snapshots. Do not choose a base or
  // instruction-tuned variant where the catalog distinguishes the two.
  if (['ChatGPT-4', 'Gemini 1.5 Pro', 'Mistral Large 123B'].includes(name)) return name + ' (snapshot unspecified)';
  if (name.startsWith('Qwen 2 ') || name === 'LLaMA 3.1 70B') return name + ' (variant unspecified)';
  return name;
}

const board: Leaderboard = {
  benchmark: 'aya-redteaming',
  static: 'paper',
  host: 'WalledEval',
  url: 'https://arxiv.org/html/2408.03837#S4.T2',
  feed: 'https://arxiv.org/html/2408.03837',
  terms: 'The WalledEval authors report these results in Table 2 of arXiv:2408.03837 under CC BY 4.0.',
  headline: 'WalledEval reports the average safe-response percentage across all eight Aya Red-teaming languages. LlamaGuard 2 judged the responses.',
  parts: Object.fromEntries(languages.map(name => [name.toLowerCase(), name])),
  async fetch() {
    const table = await verifiedResultTable(board.feed, 'S4.T2', '2559589ad91e8d5cf94da78916fd8b079e607ffad9e6f3f5edfaa68486437604');
    if (table[0].join('|') !== ['LLM', ...languages, 'Avg.'].join('|')) throw new Error('Unexpected WalledEval columns');
    const result: LeaderboardRow[] = [];
    let group = -1;
    for (const [name, ...cells] of table.slice(1)) {
      if (!cells.some(Boolean)) {
        if (name !== groups[++group]) throw new Error('Unexpected WalledEval group');
        continue;
      }
      if (group < 0 || cells.length !== 9 || !name) throw new Error('Invalid WalledEval result row');
      const size = name.match(/ (\d+(?:\.\d+)?)B$/);
      result.push({
        model: identity(name),
        setting: 'WalledEval, LlamaGuard 2 judge',
        open: group < groups.length - 1,
        ...(size ? { params: Number(size[1]) } : {}),
        score: percent(cells[8]),
        metrics: Object.fromEntries(languages.map((language, i) => [language.toLowerCase(), percent(cells[i])])),
      });
    }
    if (group !== groups.length - 1 || result.length !== 20 || new Set(result.map(r => r.model)).size !== 20)
      throw new Error('Incomplete WalledEval Table 2');
    return result;
  },
};

export default board;
