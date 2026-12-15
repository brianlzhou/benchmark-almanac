// TREC CAR Y1 passage retrieval uses the 2016 Wikipedia release. Both participant papers
// lead with MAP under automatic section membership. Their manual and lenient judgments
// evaluate a smaller pool, so only the automatic MAP is a headline here.
// The NIST run registry supplies the "mpii-" prefix and links each run to its team paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const papers = 'https://trec.nist.gov/pubs/trec26/papers/';
const mpi = papers + 'MPIID5-CAR.pdf', utd = papers + 'UTDHLTRI-CAR.pdf';
const metrics = ['MAP', 'R-Prec', 'MRR'];
const fields = ['map', 'rprec', 'mrr'];
function readScores(values: string[]) {
  if (values.length !== 3 || values.some(s => !/^(?:0\.\d+|1\.0+)$/.test(s))) throw new Error('Invalid TREC CAR Y1 scores');
  return values.map(Number);
}

function runs(pacrr: string, capar: string): LeaderboardRow[] {
  const table3 = pacrr.split('Table 3. Results for each of the three runs under various evaluation environments.')[1]?.split(/\n\s*5\s+Conclusion/)[0];
  const table5 = capar.split('Table 5: Results for submitted runs on all evaluations')[0]?.split('\f').at(-1);
  if (!table3 || !/Run\s+MAP\s+R-Prec\s+MRR\s+Automatic/.test(table3) ||
      !table5 || !/Automatic\s+Lenient\s+Manual\s+Run ID\s+(?:MAP\s+R-Prec\s+MRR\s+){3}/.test(table5)) {
    throw new Error('TREC CAR Y1 evaluation columns changed');
  }
  const rows: LeaderboardRow[] = [];
  function add(model: string, submitter: string, link: string, automatic: number[], manual: number[], lenient: number[]) {
    const stats: Record<string, number> = { rprec: automatic[1], mrr: automatic[2] };
    fields.forEach((key, i) => {
      stats['manual_' + key] = manual[i];
      stats['lenient_' + key] = lenient[i];
    });
    rows.push({ model, submitter, link, setting: 'Y1 passage retrieval, automatic MAP', score: automatic[0], metrics: stats });
  }
  const blocks = table3.trim().split(/\n\s*(Automatic|Manual(?: \(lenient\))?)\s*\n/);
  if ([blocks[1], blocks[3], blocks[5]].join('|') !== 'Automatic|Manual|Manual (lenient)') throw new Error('MPIID5 sections changed');
  const groups = [2, 4, 6].map(i => {
    const group = new Map<string, number[]>();
    for (const line of blocks[i].trim().split('\n')) {
      const [name, ...values] = line.trim().split(/\s+/);
      if (!/^nn(?:6_pos(?:_tprob)?|4_pos_hperc)$/.test(name) || group.has(name)) throw new Error('Unexpected MPIID5 run');
      group.set(name, readScores(values));
    }
    if (group.size !== 3) throw new Error('Missing MPIID5 runs');
    return group;
  });
  for (const [name, automatic] of groups[0]) {
    add('mpii-' + name, 'MPIID5', mpi + '#page=7', automatic, groups[1].get(name)!, groups[2].get(name)!);
  }
  for (const match of table5.matchAll(/^\s*(UTDHLTRI(?:NN50|NN20|AR))\s*\(z=(\d+)\)\s+([.\d ]+)$/gm)) {
    const [, name, depth, body] = match;
    const values = body.trim().split(/\s+/);
    if (values.length !== 9 || !name.endsWith(depth === '10' ? 'AR' : 'NN' + depth)) throw new Error('Unexpected UTDHLTRI result');
    add(name, 'UTDHLTRI', utd + '#page=10', readScores(values.slice(0, 3)), readScores(values.slice(6)), readScores(values.slice(3, 6)));
    rows.at(-1)!.metrics!.depth = Number(depth);
  }
  return checked(rows, 6);
}

const board: Leaderboard = {
  benchmark: 'trec-complex-answer-retrieval',
  url: 'https://pages.nist.gov/trec-browser/trec26/car/proceedings/',
  feed: mpi, static: 'paper',
  terms: 'NIST publishes the MPIID5 and UTDHLTRI papers in the TREC 2017 proceedings.',
  stats: {
    rprec: { name: 'Automatic R-precision', unit: 'score', better: 'higher' },
    mrr: { name: 'Automatic MRR', unit: 'score', better: 'higher' },
    depth: { name: 'Paragraph retrieval depth', unit: 'count' },
    ...Object.fromEntries(['Manual', 'Lenient'].flatMap(group => fields.map((key, i) => [
      group.toLowerCase() + '_' + key, { name: group + ' ' + metrics[i], unit: 'score', better: 'higher' as const },
    ]))),
  },
  async fetch() {
    const first = await pdfText(mpi);
    return runs(first, await pdfText(utd));
  },
};

export default board;
