// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'spinning-the-golden-thread',
  paper: '2409.02076',
  terms: 'Results from Table 3, Table 7 of arXiv:2409.02076. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 reports the published weighted average at 16K and 32K tokens. The authors combine main task completion with specific instruction completion (STIC-2). Table 7 adds a second prompt format for three models and gives more precise STIC-2 values for the first.',
  stats: {
    completionRate: { name: 'Main task completion rate', unit: '%', better: 'higher' },
    stic1: { name: 'STIC-1', unit: '%', better: 'higher' },
    stic2: { name: 'STIC-2', unit: '%', better: 'higher' },
    words: { name: 'Output length in words', unit: 'count' },
    context: { name: 'Claimed context length', unit: 'tokens' },
    promptStic2: { name: 'Prompt comparison STIC-2', unit: '%', better: 'higher' },
    promptRank: { name: 'Prompt comparison rank', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S3.T3',
      digest: '8ef75b12281c8eff0352',
      rows: [10, 8, 5],
      model: 0,
      score: 6,
      figureDigest: '10b97f5829da32464a47',
      names: { '10': 'LongWriter-llama3.1-8b', '8': 'Qwen2-7B-Instruct', '5': 'Mistral-7B-Instruct-v0.2' },
      setting: '16K',
      weightRows: { '10': true, '8': true, '5': true },
      metrics: { completionRate: 2, stic1: 3, stic2: 4, words: 5, context: [1, 1, 'kilo'] },
      supplements: [
        {
          anchor: 'A7.T7',
          digest: '824b8ef0e61bf50b5960',
          rows: [1, 2, 3],
          model: 1,
          metrics: { promptStic2: 3, promptRank: 6 },
          labels: {
            'LongWriter-llama3.1-8B': 'LongWriter-llama3.1-8b',
            'Qwen2-7B': 'Qwen2-7B-Instruct',
            'Mistrial-v0.2-7B': 'Mistral-7B-Instruct-v0.2',
          },
          figureDigest: 'f5512637e11fc405418f',
        },
      ],
    },
    {
      anchor: 'S3.T3',
      digest: '8ef75b12281c8eff0352',
      rows: [3, 6, 7, 9, 12, 13, 14, 15, 17, 18],
      model: 0,
      score: 6,
      figureDigest: '10b97f5829da32464a47',
      names: {
        '6': 'Phi-3-mini-3.8B (variant unspecified)',
        '7': 'Llama-3.1-8B-Instruct',
        '12': 'Mixtral-8x7B (Table 3, checkpoint disputed)',
        '13': 'Phi-3.5-8x7B (as listed)',
        '14': 'Llama-3.1-70B-Instruct',
        '15': 'Qwen2-72B-Instruct',
        '18': 'gpt-4o-2024-08-06',
      },
      setting: '16K',
      weightRows: {
        '3': true,
        '6': true,
        '7': true,
        '9': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '17': false,
        '18': false,
      },
      metrics: { completionRate: 2, stic1: 3, stic2: 4, words: 5, context: [1, 1, 'kilo'] },
    },
    {
      anchor: 'S3.T3',
      digest: '8ef75b12281c8eff0352',
      rows: [3, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15],
      model: 0,
      score: 11,
      figureDigest: '10b97f5829da32464a47',
      names: {
        '5': 'Mistral-7B-Instruct-v0.2',
        '6': 'Phi-3-mini-3.8B (variant unspecified)',
        '7': 'Llama-3.1-8B-Instruct',
        '8': 'Qwen2-7B-Instruct',
        '10': 'LongWriter-llama3.1-8b',
        '12': 'Mixtral-8x7B (Table 3, checkpoint disputed)',
        '13': 'Phi-3.5-8x7B (as listed)',
        '14': 'Llama-3.1-70B-Instruct',
        '15': 'Qwen2-72B-Instruct',
      },
      setting: '32K',
      weightRows: {
        '3': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
      },
      metrics: { completionRate: 7, stic1: 8, stic2: 9, words: 10, context: [1, 1, 'kilo'] },
    },
    {
      anchor: 'A7.T7',
      digest: '824b8ef0e61bf50b5960',
      rows: [4, 5, 6],
      model: 1,
      score: 5,
      figureDigest: 'f5512637e11fc405418f',
      setting: 'Prompt 2 (Appendix G)',
      openWeights: true,
      metrics: { completionRate: 2, stic2: 3, words: 4, promptRank: 6 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'A4.p1.1': '59eabd52660857e94632', 'A4.T5': '913b79e57f0ecadc8220' };
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
