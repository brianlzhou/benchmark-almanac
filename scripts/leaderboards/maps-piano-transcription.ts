// Strahl and Müller, ISMIR 2024, Table 1. The three training scenarios
// all use both MAPS Disklavier test groups. MB is a separate reference.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.audiolabs-erlangen.de/content/05_fau/professor/00_mueller/06_projects/82_isad2/2024_StrahlM_PianoTranscriptionSemiSup_ISMIR.pdf';
const names: Record<string,string> = {
  RV: 'ReconVAT', OF: 'Onsets and Frames', 'OF-SS4': 'Onsets and Frames SS4', MB: 'Maman and Bermano (2022)',
};
const scenarios: Record<string,string> = {
  Full: 'Full MAPS training set', Small: 'Small, AkPnBcht (23 pieces)', 'One-Shot': 'One-Shot, chp_op31 from AkPnBcht',
};
const board: Leaderboard = {
  benchmark: 'maps-piano-transcription', feed, url: feed, static: 'paper',
  terms: 'The authors publish MAPS test results and decision thresholds in Table 1 of their public ISMIR paper.',
  headline: 'Mean note F1 over the 60 ENSTDkAm and ENSTDkCl test recordings. A correct note matches the pitch and onset within 50 ms. Offsets are ignored.',
  stats: {
    notePrecision: { name: 'Note precision', unit: '%', better: 'higher' },
    noteRecall: { name: 'Note recall', unit: '%', better: 'higher' },
    framePrecision: { name: 'Frame precision', unit: '%', better: 'higher' },
    frameRecall: { name: 'Frame recall', unit: '%', better: 'higher' },
    frameF1: { name: 'Frame F1', unit: '%', better: 'higher' },
    onsetThreshold: { name: 'Onset threshold', unit: 'score' },
    frameThreshold: { name: 'Frame threshold', unit: 'score' },
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f');
    const page = pages.find(p => p.includes('Table 1: Performance metrics in percentages'));
    const full = page?.replace(/\s+/g,' ') ?? '';
    if (!page || !full.includes('MAPS MAESTRO SMD Thresholds Note Frame Note Frame Note Frame') ||
        !full.includes('τon τfr P R F1 P R F1') || !full.includes('MAPS (ENSTDkAm and ENSTDkCl)') ||
        !full.includes('139 and 60 recordings') || !full.includes('onset is within ±50 ms')) {
      throw new Error('Review MAPS test split and note-matching protocol');
    }
    let scenario = '';
    const rows: LeaderboardRow[] = [];
    for (const s of page.split('Table 1:')[0].split('\n')) {
      const line = s.trim();
      if (Object.hasOwn(scenarios,line)) { scenario = line; continue; }
      const [code,...values] = line.split(/\s+/);
      if (!Object.hasOwn(names,code)) continue;
      if (!scenario || values.length !== 20 || !values.slice(0,8).every(v => /^\d+\.\d+$/.test(v))) {
        throw new Error('Malformed MAPS row ' + line);
      }
      const [onsetThreshold, frameThreshold, notePrecision, noteRecall, score, framePrecision, frameRecall, frameF1] = values.map(Number);
      rows.push({ model: names[code], score, setting: code === 'MB' ? 'Weak supervision' : scenarios[scenario],
        metrics: { onsetThreshold, frameThreshold, notePrecision, noteRecall, framePrecision, frameRecall, frameF1 } });
    }
    if (rows.length !== 10 || new Set(rows.map(r => r.model + r.setting)).size !== 10) throw new Error('Missing MAPS model');
    return rows;
  },
};
export default board;
