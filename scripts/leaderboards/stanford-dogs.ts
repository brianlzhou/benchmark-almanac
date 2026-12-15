import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

function repository(name: string, repo: string, section: string) {
  return { name, url: 'https://github.com/' + repo + '#' + section,
    feed: 'https://raw.githubusercontent.com/' + repo + '/HEAD/README.md',
    terms: 'The implementation authors publish their own results in the public project README.' };
}
const cross = repository('CrossX', 'cswluo/CrossX', 'results');
const sef = repository('SEF', 'cswluo/SEF', 'results');
const ws = repository('WS-DAN.PyTorch', 'GuYuc/WS-DAN.PyTorch', 'performance');
const alt = repository('WS_DAN_PyTorch', 'wvinzh/WS_DAN_PyTorch', 'result');
function pct(x: string) {
  if (!/^\d{1,2}\.\d+%?$/.test(x)) throw new Error('Invalid Stanford Dogs accuracy');
  return Number(x.replace('%', ''));
}
function dogs(md: string, header: string) {
  const selected = markdownTables(md).filter(t => t[0].join('|') === header);
  const rows = selected[0]?.filter(row => row[0] === 'Stanford Dogs');
  if (selected.length !== 1 || rows?.length !== 1 || rows[0].length !== selected[0][0].length) {
    throw new Error('Changed Stanford Dogs table');
  }
  return rows[0];
}
// Both repos mention random splits for some datasets. Their own x-imdb/stdogs-imdb.py
// loads the supplied test_list.mat and retains the complete list in testdata.
const board: Leaderboard = {
  benchmark: 'stanford-dogs', url: cross.url, feed: cross.feed, terms: cross.terms,
  sources: { sef, ws, alt },
  headline: 'Breed classification accuracy on the official 8,580 test images across 120 Stanford Dogs breeds.',
  stats: { beforeRefinement: { name: 'Accuracy before attention refinement', unit: '%', better: 'higher' } },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows: LeaderboardRow[] = [];
    for (const [repo, header] of [[cross, '|CrossX-SENet-50|CrossX-ResNet-50'], [sef, '|SEF-18|SEF-50']] as const) {
      const md = await fetchText(repo.feed);
      const result = dogs(md, header);
      for (const [i, model] of header.split('|').slice(1).entries()) {
        const setting = repo === sef ? ['ResNet-18', 'ResNet-50'][i] : undefined;
        rows.push({ model, score: pct(result[i + 1]), ...(repo === sef ? { source: 'sef', setting } : {}) });
      }
    }
    const first = await fetchText(ws.feed);
    const r = dogs(first, 'Dataset|Object|Category|Train|Test|Accuracy (Paper)|Accuracy (PyTorch)|Feature Net');
    if (!first.includes('Titan Xp GPU (batch_size = 12)') || !first.includes('Inception_v3') ||
        r.slice(1, 5).join('|') !== 'Dog|120|12,000|8,580' || r[7] !== 'inception_mixed_7c') throw new Error('Changed WS-DAN recipe');
    rows.push({ model: 'WS-DAN', source: 'ws', submitter: 'GuYuc', score: pct(r[6]),
      setting: 'PyTorch, Inception v3 mixed_7c, batch size 12 on Titan Xp' });
    const second = await fetchText(alt.feed);
    if (!/Stanford-Dogs[^\n]*\|\s*Dogs\s*\|\s*120\s*\|\s*12000\s*\|\s*8580/.test(second)) throw new Error('Wrong dog split');
    const a = dogs(second, 'Dataset|ACC(this repo)|ACC Refine(this repo)|ACC(paper)');
    // The test function averages predictions on the original and attention crop.
    rows.push({ model: 'WS-DAN', source: 'alt', submitter: 'wvinzh', score: pct(a[2]),
      setting: 'PyTorch, original and refined image predictions', metrics: { beforeRefinement: pct(a[1]) } });
    return rows;
  },
};
export default board;
