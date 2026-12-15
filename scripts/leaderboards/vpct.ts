// Visual Physics Comprehension Test (VPCT): accuracy (%) on 100 bucket-prediction problems.
// Reads Epoch AI's CC BY 4.0 benchmark_data.zip (vpct_external.csv, mirroring cbrower.dev/vpct).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, parseCsv } from '../lib/util.ts';
import { EPOCH_TERMS } from '../lib/boards/epoch-runs.ts';

const ZIP_URL = 'https://epoch.ai/data/benchmark_data.zip';

const board: Leaderboard = {
  benchmark: 'vpct',
  host: 'Epoch AI',
  url: 'https://epoch.ai/benchmarks/vpct',
  feed: `${ZIP_URL} (vpct_external.csv)`,
  terms: EPOCH_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const buf = Buffer.from(await fetchBytes(ZIP_URL, {}, 3, 120_000));
    const dir = mkdtempSync(join(tmpdir(), 'vpct-'));
    let csv = '';
    try {
      const zipPath = join(dir, 'benchmark_data.zip');
      writeFileSync(zipPath, buf);
      csv = execFileSync('unzip', ['-p', zipPath, 'vpct_external.csv'], { encoding: 'utf8', maxBuffer: 1 << 24 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(csv)) {
      const rawModel = r['Model version']?.trim();
      const rawScore = Number(r.Correct);
      if (!rawModel || !Number.isFinite(rawScore)) continue;
      const effort = rawModel.match(/_(max|xhigh|high|medium|low|minimal|none|thinking|non-thinking|\d+[kK])$/);
      const model = effort ? rawModel.slice(0, effort.index) : rawModel;
      rows.push({
        model,
        ...(effort ? { setting: effort[1].toLowerCase() } : {}),
        score: rawScore <= 1 ? rawScore * 100 : rawScore,
        date: r['Release date']?.slice(0, 10) || undefined,
      });
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 VPCT rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
