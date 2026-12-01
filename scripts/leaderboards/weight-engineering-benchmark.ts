// Weight Engineering Benchmark (WEBench, Stanford): 8 frontier models on 30 hard instances across 10 categories.
// Reads RESULTS.md from the makers' public GitHub repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/StanfordBioinformatics/WEBench/main/RESULTS.md';

const CAT_KEYS = [
  'construct',
  'read',
  'repair',
  'edit',
  'adapt',
  'diagnose',
  'merge',
  'convert',
  'verify',
  'compress',
] as const;

const board: Leaderboard = {
  benchmark: 'weight-engineering-benchmark',
  url: 'https://github.com/StanfordBioinformatics/WEBench/blob/main/RESULTS.md',
  feed: FEED,
  terms: 'Published in the public StanfordBioinformatics/WEBench GitHub repository.',
  static: 'paper',
  headline: 'Pass rate across 30 hard instances (one task per operation, three instances each) after rule-compliance auditing.',
  aliases: {
    'gpt-6.2-astra': 'gpt-6-2-astra',
    'claude-fable-5-2': 'claude-fable-5-2',
    'gemini-4-neon': 'gemini-4-neon',
    'gpt-6.1-sol': 'gpt-6-1-sol',
    'gpt-6-astra': 'gpt-6-astra',
    'glm-5.3': 'glm-5-3',
    'deepseek-v4-pro': 'deepseek-v4-pro',
    'kimi-k3.1-pro': 'kimi-k3-1-pro',
  },
  parts: {
    construct: { name: 'Construct', group: 'Operation', unit: '%', better: 'higher' },
    read: { name: 'Read', group: 'Operation', unit: '%', better: 'higher' },
    repair: { name: 'Repair', group: 'Operation', unit: '%', better: 'higher' },
    edit: { name: 'Edit', group: 'Operation', unit: '%', better: 'higher' },
    adapt: { name: 'Adapt', group: 'Operation', unit: '%', better: 'higher' },
    diagnose: { name: 'Diagnose', group: 'Operation', unit: '%', better: 'higher' },
    merge: { name: 'Merge', group: 'Operation', unit: '%', better: 'higher' },
    convert: { name: 'Convert', group: 'Operation', unit: '%', better: 'higher' },
    verify: { name: 'Verify', group: 'Operation', unit: '%', better: 'higher' },
    compress: { name: 'Compress', group: 'Operation', unit: '%', better: 'higher' },
  },
  stats: {
    passed: { name: 'Instances passed', unit: 'count', better: 'higher' },
    attempted: { name: 'Counted instances', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const section = md.split(/## Eight language models on 30 instances/i)[1];
    if (!section) throw new Error('WEBench: missing 8-model comparison section');
    const lines = section.split('\n');
    const rows: LeaderboardRow[] = [];
    let inTable = false;
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('| Model')) {
        inTable = true;
        continue;
      }
      if (!inTable) continue;
      if (!line.startsWith('|')) {
        if (rows.length) break;
        continue;
      }
      if (/^\|[\s-:|]+\|$/.test(line)) continue;
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (cells.length < 13) continue;
      const idMatch = cells[0].match(/`([^`]+)`/);
      const model = idMatch ? idMatch[1] : cells[0].replace(/\*\*/g, '').trim();
      const effort = cells[1].trim();
      const totalMatch = cells[12].replace(/\*\*/g, '').match(/(\d+)\s*\/\s*(\d+)/);
      if (!totalMatch) continue;
      const passed = Number(totalMatch[1]);
      const attempted = Number(totalMatch[2]);
      if (!attempted) continue;
      const score = Math.round((passed / attempted) * 10000) / 100;
      const metrics: Record<string, number> = { passed, attempted };
      for (let i = 0; i < CAT_KEYS.length; i++) {
        const cm = cells[2 + i].match(/(\d+)\s*\/\s*(\d+)/);
        if (cm && Number(cm[2]) > 0) {
          metrics[CAT_KEYS[i]] = Math.round((Number(cm[1]) / Number(cm[2])) * 10000) / 100;
        }
      }
      rows.push({
        model,
        ...(effort ? { setting: effort } : {}),
        score,
        date: '2026-11-26',
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`WEBench: expected 8 model rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
