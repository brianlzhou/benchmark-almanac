// Inverse Turing Bench evaluates LLMs and detectors at identifying human vs AI multi-turn dialogues.
// Reads the live leaderboard table from the Apache-2.0 Gradio Space config.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { findGradioTable, guardW4Snapshot, round, stripMarkup, verifyRows, type GradioConfig } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/roc-hci/Inverse-Turing-Bench-Leaderboard';
const FEED = 'https://roc-hci-inverse-turing-bench-leaderboard.hf.space/config';

const board: Leaderboard = {
  benchmark: 'inverse-turing-bench',
  url: URL,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space published by ROC-HCI with robots.txt permitting public reads.',
  notModels: /^Human Judge$/i,
  async fetch(): Promise<LeaderboardRow[]> {
    const cfg = await fetchJson<GradioConfig>(FEED);
    const table = findGradioTable(
      cfg,
      (h) => h.includes('Model') && h.includes('Accuracy') && h.includes('User'),
      'Inverse Turing Bench',
    );
    const iModel = table.headers.indexOf('Model');
    const iUser = table.headers.indexOf('User');
    const iTime = table.headers.indexOf('Time');
    const iAcc = table.headers.indexOf('Accuracy');

    const rows: LeaderboardRow[] = [];
    for (const r of table.data) {
      const rawName = stripMarkup(r[iModel]);
      const acc = Number(stripMarkup(r[iAcc]));
      if (!rawName || !Number.isFinite(acc)) continue;

      let model = rawName;
      let setting: string | undefined;
      const modeMatch = rawName.match(/-(max|high|medium|low|no)-thinking$/i);
      if (modeMatch) {
        model = rawName.slice(0, modeMatch.index).trim();
        setting = modeMatch[1].toLowerCase() === 'no' ? 'non-thinking' : `${modeMatch[1].toLowerCase()} thinking`;
      } else if (/-thinking$/i.test(rawName)) {
        model = rawName.replace(/-thinking$/i, '').trim();
        setting = 'thinking';
      }
      model = guardW4Snapshot(model);

      const submitter = iUser >= 0 ? stripMarkup(r[iUser]) : undefined;
      const rawTime = iTime >= 0 ? stripMarkup(r[iTime]) : '';
      const date = /^\d{4}-\d{2}-\d{2}/.test(rawTime) ? rawTime.slice(0, 10) : undefined;
      const score = acc <= 1 ? round(acc * 100, 2) : round(acc, 2);

      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(submitter ? { submitter } : {}),
        ...(date ? { date } : {}),
      });
    }
    return verifyRows(rows, 15, 'Inverse Turing Bench');
  },
};

export default board;
