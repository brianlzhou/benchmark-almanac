// ICBCBench evaluates financial deep research agents and language models across objective and subjective English and Chinese tasks.
// Reads data/leaderboard.csv directly from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/DeepFin-Intelligence/ICBCBench-Leaderboard';
const FEED = `${SPACE}/raw/main/data/leaderboard.csv`;

const num = (raw: string | undefined): number | undefined => {
  if (!raw) return undefined;
  const s = raw.trim();
  if (!s || s === '-') return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
};

const board: Leaderboard = {
  benchmark: 'icbcbench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  harnesses: 'system',
  parts: {
    objectiveAvg: { name: 'Objective average', group: 'Track' },
    subjectiveAvg: { name: 'Subjective average', group: 'Track' },
    objectiveEn: { name: 'Objective (English)', group: 'Language track' },
    objectiveZh: { name: 'Objective (Chinese)', group: 'Language track' },
    subjectiveEn: { name: 'Subjective (English)', group: 'Language track' },
    subjectiveZh: { name: 'Subjective (Chinese)', group: 'Language track' },
  },
  stats: {
    expertAvg: { name: 'Expert alignment average', unit: '%', better: 'higher' },
    citationScore: { name: 'Citation score', unit: '%', better: 'higher' },
    sourceQuality: { name: 'Source quality', unit: '%', better: 'higher' },
    rmsce: { name: 'RMSCE calibration error', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const rawName = (r.model ?? '').trim();
      const overall = num(r.overall);
      if (!rawName || overall === undefined) continue;

      let model = rawName;
      let harness: string | undefined;
      const wrapped = rawName.match(/^([^(]+)\(\+(.+)\)$/);
      if (wrapped) {
        harness = wrapped[1].trim();
        model = wrapped[2].trim();
      }

      const metrics: Record<string, number> = {};
      const add = (key: string, col: string) => {
        const v = num(r[col]);
        if (v !== undefined) metrics[key] = v;
      };
      add('objectiveAvg', 'objective_avg');
      add('subjectiveAvg', 'subjective_avg');
      add('objectiveEn', 'objective_en');
      add('objectiveZh', 'objective_zh');
      add('subjectiveEn', 'subjective_en');
      add('subjectiveZh', 'subjective_zh');
      add('expertAvg', 'expert_avg');
      add('citationScore', 'citation_score');
      add('sourceQuality', 'source_quality');
      add('rmsce', 'rmsce');

      rows.push({
        model: guardSnapshot(model),
        harness,
        score: overall,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`ICBCBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
