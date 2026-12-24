// The default average includes character error on eight languages. The source
// duplicates CER in both fields there. Only four columns cover the entire suite.
import { createHash } from 'node:crypto';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { tables, type Cell } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://dkaraush.github.io/tinyasr/benchmark.html';
const models = [
  ['Telegram (tinyasr)', 'tinyasr', 'https://github.com/dkaraush/tinyasr'],
  ['omniASR-LLM-7B', 'omniasr_7b', 'https://github.com/facebookresearch/omnilingual-asr'],
  ['omniASR-CTC-300M', 'omniasr_ctc_300m', 'https://github.com/facebookresearch/omnilingual-asr'],
  ['Voxtral Small Transcribe 3', 'voxtral3', 'https://openrouter.ai/mistralai/voxtral-small-transcribe-3-0'],
];

function rate(cell: Cell, key: 'wer' | 'cer') {
  const value = cell.attrs['data-' + key];
  // Insertions can take both error rates above 100%.
  if (!/^\d+\.\d{2}$/.test(value) || !Number.isFinite(Number(value))) throw new Error('Invalid tinyasr ' + key);
  return Number(value);
}

export function tinyasrCell(cell: Cell, model: string, dataset: string, clips: number) {
  const title = cell.attrs.title?.match(/^(.+?) · (.+?) · ([a-z0-9_]+): (\d+\.\d+)% (WER|CER) \/ (\d+\.\d+)% CER \(n=(\d+)\/(\d+)\)$/);
  if (!title || cell.attrs['data-m'] !== model || title[2] !== dataset || title[3] !== model ||
      cell.text !== title[4] || title[4] !== cell.attrs['data-wer'] || title[6] !== cell.attrs['data-cer'] || cell.attrs['data-rom'] !== undefined) {
    throw new Error('Review changed tinyasr evaluation for ' + model);
  }
  const first = rate(cell, 'wer'), cer = rate(cell, 'cer');
  const used = Number(title[7]), total = Number(title[8]);
  if (!(used > 0 && used <= total && total <= clips) || (title[5] === 'CER' && first !== cer)) {
    throw new Error('Invalid tinyasr counts or CER');
  }
  return { language: title[1], primary: title[5], wer: title[5] === 'WER' ? first : undefined, cer, used, total };
}

const board: Leaderboard = {
  benchmark: 'tinyasr', url, feed: url,
  terms: 'The tinyasr project publishes a public HTML comparison at https://dkaraush.github.io/tinyasr/benchmark.html and links it from https://github.com/dkaraush/tinyasr.',
  headline: 'The default average covers 209 sets. It uses word error rate on 185 sets and character error rate on 24 sets. Lower is better.',
  measures: { cer: 'cer' },
  aliasesOnly: true,
  aliases: { 'Telegram (tinyasr)': 'tinyasr', 'Voxtral Small Transcribe 3': 'voxtral-small-transcribe-3' },
  stats: {
    cer: { name: 'Average character error rate', unit: '%', better: 'lower' },
    sets: { name: 'Scored sets', unit: 'count' },
    approxParamsM: { name: 'Approximate parameters', unit: 'millions', note: 'The publisher gives an approximate size for tinyasr.' },
  },
  partsFromFeed: true,
  async fetch() {
    const page = await fetchText(url);
    const [table, extra] = tables(page).filter(t => t.some(row => row[0]?.text === 'Average'));
    if (!table || extra || !page.includes('class="metric-btn active" data-metric="wer"') ||
        !page.includes('full-context beam=4') || !page.includes('73 languages and 209 benchmarks')) {
      throw new Error('Review changed tinyasr protocol');
    }
    const labels = table.filter(r => r[0]?.attrs.class?.includes('model-head'));
    const sizes = table.filter(r => r[0]?.text === 'Parameters');
    const totals = table.filter(r => r[0]?.text === 'Average');
    const tests = table.filter(r => r.some(c => c.attrs.class?.split(' ').includes('bench-cell')));
    const heads = labels[0], summary = totals[0]?.slice(1);
    if (labels.length !== 1 || totals.length !== 1 || sizes.length !== 1 || sizes[0].length !== heads.length + 1 ||
        heads.length < 25 || summary.length !== heads.length ||
        new Set(heads.map(h => h.text)).size !== heads.length || tests.length !== 209 ||
        summary.filter(c => c.attrs['data-cnt'] === '209').length !== models.length) {
      throw new Error('Incomplete or changed tinyasr table');
    }
    const cols = models.map(([model, id, link]) => {
      const at = heads.findIndex(h => h.text === model);
      const cell = summary[at];
      if (!cell || cell.attrs['data-cnt'] !== '209' || heads[at].attrs.title !== model + ' (209 benchmarks scored)' ||
          !heads[at].html.includes('href="' + link + '"')) throw new Error('Missing complete tinyasr model ' + model);
      const metrics: Record<string, number> = { cer: rate(cell, 'cer'), sets: 209 };
      const row: LeaderboardRow = { model, link, score: rate(cell, 'wer'), metrics, preserveSourceNumbers: true };
      const size = sizes[0][at + 1].text;
      const exact = size.match(/^(\d+(?:\.\d+)?)(M|B)$/);
      const approx = size.match(/^~(\d+(?:\.\d+)?)M$/);
      if (id === 'tinyasr' && approx) metrics.approxParamsM = Number(approx[1]);
      else if (id.startsWith('omniasr_') && exact) row.params = Number(exact[1]) / (exact[2] === 'M' ? 1000 : 1);
      else if (id !== 'voxtral3' || size !== 'Cloud') throw new Error('Review changed tinyasr model size for ' + model);
      return { at, id, row, metrics };
    });
    const parts: Record<string, BoardPart> = {};
    const scope: [string, string, string, number, string, ...string[]][] = [];
    for (const row of tests) {
      const at = row.findIndex(c => c.attrs.class?.split(' ').includes('bench-cell'));
      const bench = row[at];
      const tag = bench.attrs.title?.match(/^([a-z0-9_]+\/[a-z0-9_]+) \((\d+) clips\)$/);
      if (!tag || row.length - at - 1 !== heads.length) throw new Error('Invalid tinyasr set');
      const id = tag[1], clips = Number(tag[2]);
      const cells = cols.map(c => tinyasrCell(row[at + 1 + c.at], c.id, bench.text, clips));
      const { language, primary, total } = cells[0];
      if (cells.some(c => c.language !== language || c.primary !== primary || c.total !== total)) {
        throw new Error('Inconsistent tinyasr set ' + id);
      }
      scope.push([id, language, bench.text, clips, primary, ...cells.map(c => c.used + '/' + c.total)]);
      const short = cells.flatMap((v, j) => v.used < total ? [cols[j].row.model + ' ' + v.used + '/' + total] : []);
      const note = 'The set lists ' + clips + ' clips. The results use ' + total + ' as the denominator.' +
        (short.length ? ' Lower counts include ' + short.join(', ') + '.' : '');
      for (const metric of ['wer', 'cer'] as const) {
        if (metric === 'wer' && primary === 'CER') continue;
        const key = metric + '_' + id.replace('/', '_');
        if (parts[key]) throw new Error('Duplicate tinyasr result ' + key);
        parts[key] = { name: bench.text + ' · ' + metric.toUpperCase(), group: language, note, unit: '%', better: 'lower' };
        cols.forEach((c, j) => { c.metrics[key] = cells[j][metric]!; });
      }
    }
    // Pin the language, set, primary metric and per-model clip counts. Row order may change.
    scope.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    if (createHash('sha256').update(JSON.stringify(scope)).digest('hex') !==
        '983d1fa9bae9441413f001988c696fe5b84d33592d90a3f7bbce3bbea0af2812') {
      throw new Error('Review changed tinyasr set definitions');
    }
    board.parts = parts;
    return cols.map(c => c.row);
  },
};
export default board;
