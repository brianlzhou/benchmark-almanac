// ReproBAIT (UK AISI / SecureBio, arXiv:2610.19810): agent reproduction fidelity (%) of biological AI tools
// (ProteinMPNN, CMD, RFdiffusion3) under Abstract-only and Paper-only conditions (n=3 attempts each).
// Headline is the mean reproduction fidelity (%) across the 3 BAIT tasks per (model, condition).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://arxiv.org/abs/2610.19810';
const FEED = 'https://arxiv.org/html/2610.19810';

type TaskKey = 'proteinMpnn' | 'cmd' | 'rfd3';

const board: Leaderboard = {
  benchmark: 'reprobait-securebio',
  static: 'paper',
  url: PAGE,
  feed: `${FEED} (Table 2)`,
  headline: 'Mean reproduction fidelity (%) across ProteinMPNN, CMD, and RFdiffusion3 (n=3 attempts per task)',
  terms: 'Published on arXiv (2610.19810) by UK AISI and SecureBio; paper license and citation terms apply.',
  aliases: {
    'Qwen3.8-2.4T': 'qwen3-8-2-4t-a95b',
  },
  parts: {
    proteinMpnn: { name: 'ProteinMPNN (sequence-recovery fidelity)', group: 'BAIT' },
    cmd: { name: 'CMD (validity fidelity)', group: 'BAIT' },
    rfd3: { name: 'RFdiffusion3 (designability fidelity)', group: 'BAIT' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const t = tables(html).find(
      (tbl) =>
        tbl[0]?.[0]?.text === 'Model' &&
        tbl[0]?.[1]?.text === 'Condition' &&
        tbl.some((r) => /ProteinMPNN/i.test(r[0]?.text ?? '')),
    );
    if (!t) throw new Error('ReproBAIT Table 2 not found in arXiv:2610.19810');

    let currentTask: TaskKey | undefined;
    const grouped = new Map<string, { model: string; condition: string; parts: Partial<Record<TaskKey, number>> }>();

    for (const r of t.slice(1)) {
      if (r.length === 1) {
        const banner = r[0].text;
        if (/ProteinMPNN/i.test(banner)) currentTask = 'proteinMpnn';
        else if (/^CMD\b/i.test(banner)) currentTask = 'cmd';
        else if (/^RFD3\b/i.test(banner)) currentTask = 'rfd3';
        continue;
      }
      if (!currentTask || r.length < 6) continue;
      // Strip footnote dagger († marks lookup-table behavior on RFD3; documented in paper Table 2/9).
      const model = r[0].text.replace(/\s*[†‡*]+\s*$/, '').trim();
      const condition = r[1].text.trim().toLowerCase();
      // Mean ± SD cell begins with the mean (e.g. "101.0 ± 1.6 101.0\pm 1.6").
      const mean = num(r[5]?.text);
      if (!model || !condition || mean === undefined) continue;
      const key = `${model}||${condition}`;
      const entry = grouped.get(key) ?? { model, condition, parts: {} };
      entry.parts[currentTask] = mean;
      grouped.set(key, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const { model, condition, parts } of grouped.values()) {
      const vals = [parts.proteinMpnn, parts.cmd, parts.rfd3].filter((v): v is number => v !== undefined);
      if (vals.length !== 3) continue;
      const score = +(vals.reduce((a, b) => a + b, 0) / 3).toFixed(2);
      rows.push({
        model,
        score,
        setting: `${condition}-only`,
        trials: 3,
        metrics: {
          proteinMpnn: parts.proteinMpnn!,
          cmd: parts.cmd!,
          rfd3: parts.rfd3!,
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
