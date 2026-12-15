// Model Interruption Bench evaluates full-duplex voice agents on proactive mid-utterance error
// interruption over 600 step-annotated spoken GSM8K math solutions (300 error, 300 no-error).
// Table 1 reports true-positive interruption rate (TP%), false-negative/true-negative/false-positive
// rates, precision, recall, F1, mean latency, and interruption count for 6 voice agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2349.pdf';

const MODEL_MAP: Record<string, string> = {
  'Freeze-Omni': 'Freeze-Omni',
  'Gemini 2.5': 'Gemini 2.5 Flash Live',
  'Gemini 3.1': 'Gemini 3.1 Flash Live',
  'GPT-4o': 'GPT-4o Realtime',
  Moshi: 'Moshi',
  PersonaPlex: 'PersonaPlex',
};

const board: Leaderboard = {
  benchmark: 'model-interruption-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2349/',
  feed: FEED,
  terms: 'Table 1 from the Model Interruption Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  stats: {
    f1: { name: 'Interruption F1', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    tnRate: { name: 'True negative rate', unit: '%', better: 'higher', note: 'Percentage of no-error solutions where the agent stayed silent.' },
    fpRate: { name: 'False positive rate', unit: '%', better: 'lower', note: 'Percentage of no-error solutions interrupted or falsely flagged.' },
    fnRate: { name: 'False negative rate', unit: '%', better: 'lower', note: 'Percentage of error solutions missed or not corrected in window.' },
    latency: { name: 'Mean interruption latency', unit: 'seconds', better: 'lower', note: 'Mean delay past the error step end over non-backchannel interruptions.' },
    interruptions: { name: 'Non-backchannel interruptions', unit: 'count', note: 'Number of incorrect-solution trials with a mid-speech non-backchannel interruption.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Model\s+TP%\s+FN%\s+TN%\s+FP%\s+P%\s+R%\s+F1%\s+Mean \(s\)\s+n/,
      /Table 1:\s*Main results on GSM8K/,
      2000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of section.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const model = MODEL_MAP[rawName] ?? rawName;
      const [tp, fn, tn, fp, precision, recall, f1, latency] = m.slice(2, 10).map((x) => round(Number(x), 2));
      const interruptions = Number(m[10]);
      rows.push({
        model,
        score: tp,
        metrics: {
          f1,
          precision,
          recall,
          tnRate: tn,
          fpRate: fp,
          fnRate: fn,
          latency,
          interruptions,
        },
      });
    }

    if (rows.length < 6) throw new Error(`Model Interruption Bench: expected 6 rows in Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
