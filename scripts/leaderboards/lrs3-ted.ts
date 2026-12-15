// The public Auto-AVSR model zoo distinguishes its tuned LRS3 results from the paper.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'lrs3-ted',
  url: 'https://github.com/mpc001/auto_avsr#model-zoo',
  feed: 'https://raw.githubusercontent.com/mpc001/auto_avsr/HEAD/README.md',
  host: 'Auto-AVSR authors',
  terms:
    'Ma et al. publish the LRS3 checkpoint results in the public Auto-AVSR model zoo. The repository identifies Apache 2.0 for the code only.',
  headline:
    'The Auto-AVSR authors report LRS3 word error rate for visual speech recognition. The repository lists the LRS3 test split as the default for both validation and testing. The authors note that some tuned results differ from their paper.',
  static: 'paper',
  stats: {
    trainingHours: {
      name: 'Training data',
      unit: 'hours',
      note: 'The authors give conflicting training hours for the 23h checkpoint, so that value is omitted.',
    },
  },
  async fetch() {
    const raw = await fetchText(board.feed, {}, 1);
    if (createHash('sha256').update(raw).digest('hex') !== '620caafe9d1aa5fd2b47ae88b672420f045e5c460341ef1f68256c8b86b97908')
      throw new Error('Auto-AVSR report changed. Review the LRS3 table again.');
    const section = raw.split('<summary>LRS3</summary>')[1]?.split('</details>')[0];
    if (!section) throw new Error('Missing Auto-AVSR LRS3 section');
    const grid = section
      .split(/\r?\n/)
      .filter((line) => line.startsWith('|'))
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((s) => s.trim()),
      );
    if (grid.length !== 8 || grid[0].join('|') !== 'Model|Training data (h)|WER [%]|Params (M)|MD5')
      throw new Error('Unexpected Auto-AVSR LRS3 columns');
    const rows: LeaderboardRow[] = [];
    for (const [label, hours, wer, params] of grid.slice(2)) {
      const model = label.match(/\x60([a-z0-9_]+\.pth)\x60/)?.[1];
      if (!model || !/^(vsr|asr)_/.test(model)) throw new Error('Unknown Auto-AVSR checkpoint');
      if (model.startsWith('asr_')) continue;
      if (![hours, wer, params].every((x) => /^[0-9]+(?:\.[0-9]+)?$/.test(x)))
        throw new Error('Non-numeric Auto-AVSR result');
      const row: LeaderboardRow = {
        model,
        setting: 'Visual speech recognition',
        score: Number(wer),
        params: Number(params) / 1000,
      };
      // The 23h label and the subset description disagree with the 438-hour cell.
      if (model !== 'vsr_trlrs3_23h_base.pth') row.metrics = { trainingHours: Number(hours) };
      rows.push(row);
    }
    if (rows.length !== 4 || new Set(rows.map((r) => r.model)).size !== 4)
      throw new Error('Expected four distinct visual checkpoints');
    return rows;
  },
};
export default board;
