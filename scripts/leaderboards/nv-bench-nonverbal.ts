// Table 5 explicitly covers the full benchmark. Table 4 breaks the results down by language and label count.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
import type { BoardPart, Leaderboard } from './types.ts';

const feed = 'https://arxiv.org/html/2603.15352';
const parts: Record<string, BoardPart> = {};
const labels = [
  ['Cer', 'Character error rate', '%', 'lower'],
  ['Pcer', 'Paralinguistic character error rate', '%', 'lower'],
  ['Ocer', 'Overall character error rate', '%', 'lower'],
  ['Sim', 'Speaker similarity', 'score', 'higher'],
  ['Dnsmos', 'DNSMOS', 'score', 'higher'],
] as const;
function languageColumns(language: 'Mandarin' | 'English', start: number) {
  const metrics: Record<string, number> = {};
  for (const [count, offset] of [
    ['Single', 1],
    ['Multi', 6],
  ] as const) {
    for (const [i, [suffix, name, unit, better]] of labels.entries()) {
      const key = language.toLowerCase() + count + suffix;
      const group = language + ', ' + count.toLowerCase() + '-label';
      parts[key] = { name: group + ' · ' + name, group, unit, better };
      metrics[key] = offset + i;
    }
  }
  return {
    anchor: 'S3.T4',
    digest: '60b73c9a640891a7d87b',
    figureDigest: '17d46f8e394a0116a184',
    model: 0,
    rows: Array.from({ length: 6 }, (_, i) => i + start),
    metrics,
  };
}
const blocks: Parameters<typeof publishedRows>[1] = [
  {
    anchor: 'S4.T5',
    digest: '46cf566540ed3bc01b01',
    figureDigest: '35fdede91882628b0f54',
    model: 0,
    score: 1,
    rows: [2, 3, 4, 5, 6, 7],
    setting: 'Table 5, full NV-Bench protocol with supported-event limits for baselines',
    // Section 4.2.1 states these four sizes. The paper omits the sizes of CV3 and its fine-tuned counterpart.
    parameterCounts: { 2: 3, 3: 0.5, 4: 0.5, 6: 0.5 },
    // The parser's std selector reads the number after ±. The authors do not specify the interval type.
    metrics: { fd: 2, imos: 3, imosSpread: [3, 1, 'std'], nmos: 4, nmosSpread: [4, 1, 'std'] },
    supplements: [languageColumns('Mandarin', 5), languageColumns('English', 13)],
  },
];
const board: Leaderboard = {
  benchmark: 'nv-bench-nonverbal',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.15352',
  feed,
  terms: 'Ni and colleagues publish these results in Tables 4 and 5 of the NV-Bench paper, version 2 (CC BY-NC-SA 4.0).',
  headline:
    'Table 5 reports Fréchet Audio Distance (FAD) across NV-Bench. Lower values indicate closer agreement with real audio. The authors restrict limited baselines to supported events. They assess instruction alignment separately.',
  parts,
  stats: {
    fd: {
      name: 'Fréchet distance (FD)',
      unit: 'score',
      better: 'lower',
      note: 'The authors use PANNs features to measure the distribution difference.',
    },
    imos: {
      name: 'Instruction accuracy (IMOS)',
      unit: 'score',
      better: 'higher',
      note: 'Ten annotators rate 100 utterances per system on a five-point scale.',
    },
    imosSpread: { name: 'IMOS reported ±', unit: 'score', note: 'The paper does not specify the type of uncertainty.' },
    nmos: {
      name: 'Naturalness (NMOS)',
      unit: 'score',
      better: 'higher',
      note: 'Ten annotators rate 100 utterances per system on a five-point scale.',
    },
    nmosSpread: { name: 'NMOS reported ±', unit: 'score', note: 'The paper does not specify the type of uncertainty.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'ace60aca09f90e9e5ab8ea27b392d9045b4d5325cb418061e3240c68e804235a'
    )
      throw new Error('NV-Bench paper changed');
    const rows = publishedRows(html, blocks);
    if (rows.length !== 6 || rows.some((r) => Object.keys(r.metrics ?? {}).length !== (r.model === 'Orpheus-TTS' ? 21 : 25)))
      throw new Error('NV-Bench field count changed');
    return rows;
  },
};
export default board;
