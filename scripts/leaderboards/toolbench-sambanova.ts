// Qiantong Xu's eight-tool benchmark (2305.16504), separate from OpenBMB's ToolLLM (2307.16789).
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, key } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/qiantong-xu/toolbench-leaderboard';
const FEED = PAGE + '/raw/main/app.py';
const COLUMNS = ['Model', 'Tuned on ToolBench', 'Avg.', 'Open Weather', 'The Cat API', 'Home Search',
  'Trip Booking', 'Google Sheets', 'VirtualHome', 'WebShop Long', 'WebShop Short', 'Tabletop'];

function points(s: string): number {
  if (!/^(?:0|[1-9]\d{0,2})(?:\.\d+)?$/.test(s) || Number(s) > 100)
    throw new Error('Invalid ToolBench result');
  return Number(s);
}

// The Space rounds the mean via pandas.DataFrame.round(1), with ties going to the even digit.
function tenth(n: number): number {
  const x = 10 * n;
  const lower = Math.floor(x);
  return (x - lower === 0.5 ? lower + (lower % 2) : Math.round(x)) / 10;
}

function parseFeed(text: string): LeaderboardRow[] {
  // Read only the two literal result strings. Never execute the downloaded Python program.
  const src = text.replace(/\r\n/g, '\n');
  const header = src.match(/^COLUMN_NAMES\s*=\s*(\[.*\])$/m)?.[1];
  if (!header || JSON.stringify(JSON.parse(header)) !== JSON.stringify(COLUMNS)
    || !src.includes('https://arxiv.org/abs/2305.16504)') || !src.includes('https://github.com/sambanova/toolbench/)')
    || !src.includes('3-shot performance') || !src.includes('block.load(get_baseline_df, outputs=data)'))
    throw new Error('Unexpected SambaNova ToolBench source');

  // Pin only the publisher's parsing, averaging and rounding functions. Result values and new models remain live.
  const protocol = src.slice(src.indexOf('\ndef parse_line('), src.indexOf('\nCITATION_BUTTON_LABEL')).trim();
  if (createHash('sha256').update(protocol).digest('hex') !== 'da4c9c5125ae0e1122a3f40a5de35c3f511d63a30047657d9845a7224a5413e0')
    throw new Error('SambaNova changed the leaderboard calculation');

  const pieces = src.split("'''");
  if (pieces.length !== 5 || !/\nUNTUNED_MODEL_RESULTS\s*=\s*$/.test(pieces[0])
    || !/^\nTUNED_MODEL_RESULTS\s*=\s*$/.test(pieces[2]) || !/^\n+def parse_line\(/.test(pieces[4])
    || (src.match(/^COLUMN_NAMES\s*=/gm) ?? []).length !== 1
    || (src.match(/^(?:UN)?TUNED_MODEL_RESULTS\s*=/gm) ?? []).length !== 2)
    throw new Error('Expected both ToolBench tables');

  const checkpoints = new Map([
    ['gpt4', 'https://platform.openai.com/docs/models/gpt-4'],
    ['text-davinci-003', 'https://platform.openai.com/docs/models/gpt-3'],
    ['gpt-3.5-turbo', 'https://platform.openai.com/docs/models/gpt-3-5'],
    ['text-curie-001', 'https://platform.openai.com/docs/models/gpt-3'],
    ['llama-13b-alpaca', 'https://huggingface.co/chavinlo/gpt4-x-alpaca'],
    ['neox-20b', 'https://huggingface.co/EleutherAI/gpt-neox-20b'],
    ['CodeLlama-34b-Instruct-hf', 'https://huggingface.co/codellama/CodeLlama-34b-Instruct-hf'],
    ['starcoder', 'https://huggingface.co/bigcode/starcoder'], ['dolly-v2-12b', ''],
  ]);
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const [table, block] of [pieces[1], pieces[3]].entries()) {
    const lines = block.split('\n');
    if (lines.length < [41, 3][table]) throw new Error('ToolBench incomplete board');
    for (const line of lines) {
      const cells = line.trim().replace(/\\\\$/, '').split('&').map(v => v.trim());
      const name = cells[0].match(/^\[([A-Za-z0-9][A-Za-z0-9._-]*)\]\((https:\/\/(?:huggingface\.co|platform\.openai\.com)\/[\w./-]+)?\)$/);
      if (!name || cells.length !== 10 || (!name[2] && name[1] !== 'dolly-v2-12b'))
        throw new Error('Malformed ToolBench row');
      const label = name[1];
      if (!key(label) || seen.has(key(label))) throw new Error('Duplicate ToolBench model');
      seen.add(key(label));
      if (Boolean(table) !== label.endsWith('-toolbench')) throw new Error('Unexpected ToolBench tuning label');
      const link = name[2] ?? '';
      const expected = checkpoints.get(label);
      if (expected === undefined ? !link.startsWith('https://huggingface.co/')
        || link.split('/').at(-1)?.toLowerCase() !== label.toLowerCase() : link !== expected)
        throw new Error('Unexpected ToolBench checkpoint');
      const home = cells[6].split('/').map(v => points(v.trim()));
      if (home.length !== 2) throw new Error('Expected VirtualHome executability and LCS');
      const [weather, cat, house, trip, sheets] = cells.slice(1, 6).map(points);
      const [long, short, tabletop] = cells.slice(7).map(points);
      const [executable, lcs] = home;
      // Follow the live Space's summation order. StarCoder displays 49.7 when this runs in order.
      const score = tenth((weather + cat + house + trip + sheets + lcs + short + tabletop) / 8);
      const model = /^(?:gpt4|gpt-3\.5-turbo)$/i.test(label) ? label + ' [snapshot unspecified]' : label;
      rows.push({ model, score, setting: table ? '3-shot, tuned on ToolBench' : '3-shot, untuned',
        metrics: { weather, cat, house, trip, sheets, executable, lcs, long, short, tabletop } });
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'toolbench-sambanova', url: PAGE, feed: FEED,
  terms: 'The authors publish the results and calculation in their public Hugging Face Space. The project and hosting terms apply.',
  headline: 'The three-shot average uses all eight tools, with VirtualHome’s longest common subsequence and WebShop Short as the scores for those tools.',
  aliases: {
    'neox-20b': 'gpt-neox-20b', 'dolly-v2-12b': 'dolly-2-0-12b',
    'CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
  },
  parts: {
    weather: { name: 'Open Weather', group: 'Success rate' },
    cat: { name: 'The Cat API', group: 'Success rate' },
    house: { name: 'Home Search', group: 'Success rate' },
    trip: { name: 'Trip Booking', group: 'Success rate' },
    sheets: { name: 'Google Sheets', group: 'Success rate' },
    executable: { name: 'VirtualHome executability', group: 'VirtualHome', note: 'The first value in the source pair measures whether the program runs. The average omits it.' },
    lcs: { name: 'VirtualHome longest common subsequence', group: 'VirtualHome', note: 'The second value compares the action sequence with the reference.' },
    long: { name: 'WebShop Long', group: 'Reward', note: 'The board excludes the long setting from the average.' },
    short: { name: 'WebShop Short', group: 'Reward' },
    tabletop: { name: 'Tabletop', group: 'Success rate' },
  },
  async fetch() { return parseFeed(await fetchText(FEED, {}, 1)); },
};
export default board;
