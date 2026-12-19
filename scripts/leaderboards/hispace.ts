import type { Leaderboard } from './types.ts';
import { hispaceFeed, hispaceHome, hispaceParts, hispaceTables, readHispace } from '../lib/boards/hispace.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { fetchText } from '../lib/util.ts';

const read = () => readHispace(url => fetchText(url, { redirect: 'error' }, 1));

export default {
  benchmark: 'hispace', url: hispaceHome + '/#leaderboard', feed: hispaceFeed,
  terms: 'The authors publish the scores on a public project page and in its linked data file.',
  parts: hispaceParts,
  // The project presets select Instruct and the 2508 checkpoints, which the page abbreviates.
  // https://github.com/fleurs03/humans-in-space/blob/41b032bed813ca115bc1430b8095126bc33afca7/configs/models.json
  aliases: {
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-30B-A3B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-2B': 'qwen3-vl-2b-instruct',
    'MiMo-VL-7B-RL': 'mimo-vl-7b-rl-2508',
    'MiMo-VL-7B-SFT': 'mimo-vl-7b-sft-2508',
  },
  async fetch() { return (await read()).rows; },
  async fetchWithTables(resolve, retrieved) {
    const data = await read();
    preservePublishedResults('hispace', data.rows, resolve);
    return { rows: data.rows, tables: { hispace: hispaceTables(data, resolve, retrieved) } };
  },
} satisfies Leaderboard;
