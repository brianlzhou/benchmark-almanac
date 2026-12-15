import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const repo = 'mpc001/Visual_Speech_Recognition_for_Multiple_Languages';
const base = 'https://raw.githubusercontent.com/' + repo + '/HEAD/';
const feed = base + 'README.md';
const board: Leaderboard = {
  benchmark: 'lip-reading-sentences-2', static: 'paper', feed,
  url: 'https://github.com/' + repo + '#vsr-for-multiple-languages-models',
  host: 'Visual Speech Recognition for Multiple Languages',
  terms: 'The authors publish the LRS2 checkpoint table and decoder configuration in their public repository.',
  headline: 'Word error rate for visual-only sentence transcription on LRS2.',
  stats: { sizeMB: { name: 'Checkpoint size (MB)', unit: 'score' } },
  async fetch() {
    const md = await fetchText(feed);
    const section = md.split('<summary>Lip Reading Sentences 2 (LRS2)</summary>')[1]?.split('</details>')[0];
    const row = section?.match(/\|\s*\*\*Visual-only\*\*\s*\|\s*\|\s*-\s*\|\s*(\d+\.\d+)\s*\|[^\n|]*\|\s*(\d+)\s*\|/);
    if (!row || !section.includes('WER') || !section.includes('size (MB)') || row[1] !== '26.1') throw new Error('LRS2 table changed');
    const conf = await fetchText(base + 'configs/LRS2_V_WER26.1.ini');
    const settings = ['modality=video', 'v_fps=25', 'model_path=benchmarks/LRS2/models/LRS2_V_WER26.1/model.pth',
      'rnnlm=benchmarks/LRS2/language_models/lm_en/model.pth', 'beam_size=40', 'penalty=0.5', 'ctc_weight=0.1', 'lm_weight=0.6'];
    if (settings.some(s => !conf.split(/\r?\n/).includes(s))) throw new Error('Unrecognized LRS2 protocol');
    return [{ model: 'VSR for Multiple Languages', score: Number(row[1]), metrics: { sizeMB: Number(row[2]) },
      setting: 'Visual only, 25 fps, English LM, beam 40, penalty 0.5, CTC weight 0.1, LM weight 0.6' }];
  },
};
export default board;
