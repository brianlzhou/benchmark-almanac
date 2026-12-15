// Strahl and Müller, ISMIR 2024, Table 1, SMD. Columns in order are note and frame precision, recall and F1.
// Sections 4.2–4.5 specify all 50 test performances, onset tolerance, thresholds and three different MAPS training regimes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www.audiolabs-erlangen.de/content/05_fau/professor/00_mueller/06_projects/82_isad2/2024_StrahlM_PianoTranscriptionSemiSup_ISMIR.pdf";

const board: Leaderboard = {
  benchmark: "saarland-midi-audio-piano",
  url: "https://www.audiolabs-erlangen.de/content/05_fau/professor/00_mueller/06_projects/82_isad2/2024_StrahlM_PianoTranscriptionSemiSup_ISMIR.pdf#page=5",
  feed,
  host: "Strahl and Müller",
  static: 'paper',
  terms: "The authors publish this paper for public reading. Only attributed numerical results are extracted.",
  headline: "Note F1 averaged over all 50 Saarland piano performances. A correct note has the right pitch and an onset within 50 ms. Full, Small and One-Shot refer to the labeled training data.",
  stats: {
    notePrecision: { name: "Note precision", unit: "%", better: "higher" },
    noteRecall: { name: "Note recall", unit: "%", better: "higher" },
    framePrecision: { name: "Frame precision", unit: "%", better: "higher" },
    frameRecall: { name: "Frame recall", unit: "%", better: "higher" },
    frameF1: { name: "Frame F1", unit: "%", better: "higher" },
    onsetThreshold: { name: "Onset threshold", unit: "score" },
    frameThreshold: { name: "Frame threshold", unit: "score" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const paper = await pdfText(feed);
    const table = paper.match(/MAPS\s+MAESTRO\s+SMD\s+Thresholds\s+((?:Note\s+Frame\s+){3}[\s\S]*?)Table 1: Performance metrics in percentages/);
    if (!table || !paper.includes('on the entire SMD dataset') || !paper.includes('SMD comprises 50 performances') ||
        !paper.includes('the onset is within ±50 ms') || !paper.includes('23 non-overlapping piano pieces') ||
        !paper.includes('single recording (chp_op31') || !paper.includes('SptkBGAm')) throw Error('SMD protocol or table missing');
    const lines = table[1].trim().split('\n').map(l => l.trim().split(/\s+/));
    if (lines[1].slice(2).join(' ') !== Array(6).fill('P R F1').join(' ') || lines.length !== 15) {
      throw Error('Changed SMD precision, recall or F1 columns');
    }
    const rows: LeaderboardRow[] = [];
    let group = '';
    const scenarios: Record<string,string> = {
      Full: 'Full MAPS training set',
      Small: 'Small, 23 AkPnBcht pieces',
      'One-Shot': 'One-Shot, AkPnBcht chp_op31',
    };
    for (const [label,...cells] of lines.slice(2)) {
      if (Object.hasOwn(scenarios,label) && !cells.length) { group = scenarios[label]; continue; }
      if (!group || cells.length !== 20) throw Error('Unexpected SMD table layout');
      if ((label === 'RV' || label === 'MB') && cells.slice(-6).every(x => x === '-')) continue;
      if (!['OF','OF-SS4'].includes(label) || !cells.slice(0,2).every(x => /^0\.\d{2}$/.test(x)) ||
          !cells.slice(-6).every(x => /^\d{1,2}\.\d$/.test(x))) throw Error('Unrecognized SMD observation');
      const [onsetThreshold,frameThreshold] = cells.slice(0,2).map(Number);
      const [notePrecision,noteRecall,score,framePrecision,frameRecall,frameF1] = cells.slice(-6).map(Number);
      const supervised = label === 'OF';
      rows.push({ model: supervised ? 'Onsets and Frames (OF)' : 'Onsets and Frames (OF-SS4)',
        setting: group + (supervised ? ', supervised' : ', semi-supervised with unlabeled MAESTRO'),
        score, metrics: { notePrecision,noteRecall,framePrecision,frameRecall,frameF1,onsetThreshold,frameThreshold } });
    }
    if (rows.length !== 6) throw Error('Missing SMD training variants');
    return checkedRows(rows, 6, 'Saarland MIDI-Audio Piano Music');
  },
};
export default board;
