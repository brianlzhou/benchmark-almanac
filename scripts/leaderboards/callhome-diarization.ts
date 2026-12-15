// Performance Evaluation Results, CALLHOME-Part2, DER (full), all seven latency rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://huggingface.co/nvidia/Nemotron-3-Diarization";

const board: Leaderboard = {
  benchmark: "callhome-diarization",
  url: feed,
  feed,
  host: "NVIDIA",
  static: 'paper',
  terms: "NVIDIA publishes numerical evaluation results on its public Nemotron 3 Diarization model card. The LDC recordings are not redistributed.",
  headline: "Diarization error rate on CALLHOME Part 2, including overlap, with a 0.25-second collar. The speaker counts use the same full set.",
  parts: {
    spk2: { name: "2 speakers", group: "Speaker count" },
    spk3: { name: "3 speakers", group: "Speaker count" },
    spk4: { name: "4 speakers", group: "Speaker count" },
    spk5: { name: "5 speakers", group: "Speaker count" },
    spk6: { name: "6 speakers", group: "Speaker count" },
  },
  stats: {
    latency: { name: "Latency", unit: "seconds", better: "lower" },
    sca: { name: "Speaker counting accuracy", unit: "%", better: "higher" },
    mae: { name: "Mean absolute speaker count error", unit: "score", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const section = html.match(/>\s*CALLHOME-Part2\s*<\/span>\s*<\/h4>([\s\S]*?)(?:<h4|$)/i)?.[1] ?? '';
    const expected = ['Model', 'Latency', ...[2, 3, 4, 5, 6].map(n => 'DER ↓ (' + n + ' spk)'),
      'DER ↓ (full)', 'SCA ↑ (full)', 'MAE ↓ (full)'];
    const table = tables(section).find(t => t[0]?.map(c => c.text).join('|') === expected.join('|'));
    if (!table || !html.includes('CALLHOME-Part2')) throw Error('Missing full CALLHOME-Part2 results');
    const rows = table.slice(1).map(row => {
      const [model, delay, ...cells] = row.map(c => c.text);
      if (!/^\d+(?:\.\d+)? s$/.test(delay) || cells.length !== 8 ||
        !cells.every(v => /^\d+(?:\.\d+)?$/.test(v))) throw Error('Unexpected latency or error column');
      const [spk2, spk3, spk4, spk5, spk6, score, sca, mae] = cells.map(Number);
      return { model, score, setting: delay + ' latency',
        metrics: { latency: parseFloat(delay), spk2, spk3, spk4, spk5, spk6, sca, mae } };
    });
    return checkedRows(rows, 7, 'CALLHOME-Part2');
  },
};
export default board;
