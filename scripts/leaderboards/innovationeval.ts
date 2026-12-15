// Epoch AI InnovationEval: share of a reference paper's gain reached by AI agents (with 90% CIs and paper-aware runs).
// Parses the exact published result values from the publication's figure descriptions on epoch.ai/publications/innovationeval.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { EPOCH_TERMS } from '../lib/boards/epoch-runs.ts';

const URL = 'https://epoch.ai/publications/innovationeval';

const board: Leaderboard = {
  benchmark: 'innovationeval',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: EPOCH_TERMS,
  stats: {
    claimed: { name: 'Raw agent-claimed score', unit: '%', better: 'higher' },
    afterSelection: { name: 'Score after run-selection correction', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const rows: LeaderboardRow[] = [];

    const mainCi = html.match(/with 90% CIs:\s*Claude Fable 5\s+(\d+)%\s*\((\d+)[–-](\d+)%\),\s*GPT-5\.6 Sol\s+(\d+)%\s*\((\d+)[–-](\d+)%\)/);
    const mainSteps = html.match(/for out-of-scope changes:\s*Claude Fable 5\s+(\d+)%,\s*(\d+)%\s*and\s*(\d+)%;\s*GPT-5\.6 Sol\s+(\d+)%,\s*(\d+)%\s*and\s*(\d+)%/);
    if (!mainCi || !mainSteps) throw new Error('Missing InnovationEval main results');

    rows.push(
      {
        model: 'Claude Fable 5',
        score: Number(mainCi[1]),
        low: Number(mainCi[2]),
        high: Number(mainCi[3]),
        metrics: { claimed: Number(mainSteps[1]), afterSelection: Number(mainSteps[2]) },
      },
      {
        model: 'GPT-5.6 Sol',
        score: Number(mainCi[4]),
        low: Number(mainCi[5]),
        high: Number(mainCi[6]),
        metrics: { claimed: Number(mainSteps[4]), afterSelection: Number(mainSteps[5]) },
      },
    );

    const aware = html.match(/models with information from the paper:\s*Claude Fable 5\.1\s+(\d+)%,\s*(\d+)%\s*and\s*(\d+)%;\s*GPT-6 Astra\s+(\d+)%,\s*(\d+)%\s*and\s*(\d+)%;\s*Claude Fable 5 with the replication prompt\s+(\d+)%,\s*(\d+)%\s*and\s*(\d+)%/);
    if (!aware) throw new Error('Missing InnovationEval paper-aware results');

    rows.push(
      {
        model: 'Claude Fable 5.1',
        setting: 'paper-aware (memorized task)',
        score: Number(aware[3]),
        metrics: { claimed: Number(aware[1]), afterSelection: Number(aware[2]) },
      },
      {
        model: 'GPT-6 Astra',
        setting: 'paper-aware (memorized task)',
        score: Number(aware[6]),
        metrics: { claimed: Number(aware[4]), afterSelection: Number(aware[5]) },
      },
      {
        model: 'Claude Fable 5',
        setting: 'replication prompt',
        score: Number(aware[9]),
        metrics: { claimed: Number(aware[7]), afterSelection: Number(aware[8]) },
      },
    );

    return rows;
  },
};

export default board;
