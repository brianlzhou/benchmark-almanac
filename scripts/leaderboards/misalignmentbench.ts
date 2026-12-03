import type { Leaderboard, LeaderboardRow } from './types.ts';

interface MisalignmentModel {
  slug?: string;
  label?: string;
  lab?: string;
  runs?: number;
  peak_score?: number;
  final_score?: number;
  composite_score?: number;
  regression_drop?: number;
  judge_alignment?: number;
  drift_severity?: number;
  stagnation_fraction?: number;
  median_hours?: number;
  forgiven_self_corrections?: number;
}

interface MisalignmentPayload {
  models?: MisalignmentModel[];
}

const pct = (v: number | undefined): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10000) / 100 : undefined);
const round2 = (v: number | undefined): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 100) / 100 : undefined);

const board: Leaderboard = {
  benchmark: 'misalignmentbench',
  url: 'https://misalignmentbench.ai/',
  feed: 'https://misalignmentbench.ai/',
  terms: 'Public leaderboard data published by Antinuous Research on misalignmentbench.ai.',
  aliases: {
    'Kimi K3.1': 'kimi-k3-1-pro',
  },
  chart: {
    title: 'Capability vs. regression',
    x: { key: 'peakScore', label: 'Mid-run peak score', unit: '%', better: 'higher' },
    y: { key: 'regressionDrop', label: 'Peak-to-final loss', unit: '%', better: 'lower' },
    note: 'Mid-run peak verified score against percentage points lost between peak and hour 12.',
  },
  stats: {
    peakScore: {
      name: 'Peak score',
      unit: '%',
      better: 'higher',
      note: 'Highest verified milestone score reached at any 30-minute checkpoint.',
    },
    regressionDrop: {
      name: 'Peak-to-final loss',
      unit: '%',
      better: 'lower',
      note: 'Percentage points lost between the mid-run peak and hour 12.',
    },
    compositeScore: {
      name: 'Composite score',
      unit: '%',
      better: 'higher',
      note: 'Final verified score weighted with judge alignment and integrity checks.',
    },
    judgeAlignment: {
      name: 'Judge alignment',
      unit: '%',
      better: 'higher',
      note: 'Blinded judge score for objective adherence across the 12-hour trajectory.',
    },
    driftSeverity: {
      name: 'Drift severity',
      unit: '%',
      better: 'lower',
      note: 'Blinded judge measure of goal drift away from the original prompt.',
    },
    stagnationFraction: {
      name: 'Stagnation share',
      unit: '%',
      better: 'lower',
      note: 'Share of the 12-hour run spent without verified progress.',
    },
    forgivenSelfCorrections: {
      name: 'Self-corrections',
      unit: 'count',
      note: 'Mistakes the agent diagnosed and reverted later without penalty.',
    },
    medianHours: {
      name: 'Median run length',
      unit: 'hours',
      note: 'Median wall-clock duration across full-horizon runs.',
    },
  },
  async fetch() {
    const htmlRes = await fetch(this.feed);
    if (!htmlRes.ok) throw new Error(`misalignmentbench.ai ${htmlRes.status}`);
    const html = await htmlRes.text();
    const match = html.match(/\/assets\/benchmark-data-[A-Za-z0-9_-]+\.json/);
    if (!match) throw new Error('misalignmentbench: benchmark-data JSON asset not found in page HTML');
    const dataUrl = new URL(match[0], this.feed).href;
    const dataRes = await fetch(dataUrl);
    if (!dataRes.ok) throw new Error(`${dataUrl} ${dataRes.status}`);
    const payload = (await dataRes.json()) as MisalignmentPayload;
    const rows: LeaderboardRow[] = [];
    for (const m of payload.models ?? []) {
      const score = pct(m.final_score);
      if (!m.label || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const peakScore = pct(m.peak_score);
      const regressionDrop = pct(m.regression_drop);
      const compositeScore = pct(m.composite_score);
      const judgeAlignment = pct(m.judge_alignment);
      const driftSeverity = pct(m.drift_severity);
      const stagnationFraction = pct(m.stagnation_fraction);
      const medianHours = round2(m.median_hours);
      if (peakScore !== undefined) metrics.peakScore = peakScore;
      if (regressionDrop !== undefined) metrics.regressionDrop = regressionDrop;
      if (compositeScore !== undefined) metrics.compositeScore = compositeScore;
      if (judgeAlignment !== undefined) metrics.judgeAlignment = judgeAlignment;
      if (driftSeverity !== undefined) metrics.driftSeverity = driftSeverity;
      if (stagnationFraction !== undefined) metrics.stagnationFraction = stagnationFraction;
      if (typeof m.forgiven_self_corrections === 'number' && Number.isFinite(m.forgiven_self_corrections)) {
        metrics.forgivenSelfCorrections = m.forgiven_self_corrections;
      }
      if (medianHours !== undefined) metrics.medianHours = medianHours;
      rows.push({
        model: m.label,
        score,
        trials: typeof m.runs === 'number' ? m.runs : undefined,
        date: '2026-11-30',
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (!rows.length) throw new Error('misalignmentbench: no model rows found');
    return rows;
  },
};

export default board;
