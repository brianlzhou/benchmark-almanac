// CompassBench v1.2 (April 2024 edition of OpenCompass's CompassRank LLM benchmark suite).
// Reads OpenCompass's published 2024-04 CDN JSON file directly and preserves overall and domain scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://cdn.opencompass.org.cn/assets/llm-rank/llm-data-v2.24-04.20240509.json';

interface TableRow {
  model?: string;
  chat_or_base?: string;
  Average?: number;
  [k: string]: unknown;
}

const board: Leaderboard = {
  benchmark: 'compassbench-1-2',
  static: 'paper',
  url: 'https://rank.opencompass.org.cn/leaderboard-llm',
  feed: FEED,
  terms: 'OpenCompass robots restrictions include leaderboard data paths. The Almanac credits OpenCompass and links the source.',
  aliases: {
    'GPT-4-Turbo': 'gpt-4-turbo-nov-2023',
    'Qwen1.5-110B-Chat': 'qwen1-5-110b',
    'Qwen1.5-72B-Chat': 'qwen1-5-72b',
    'Qwen1.5-32B-Chat': 'qwen1-5-32b',
    'Qwen1.5-14B-Chat': 'qwen1-5-14b',
    'Qwen1.5-7B-Chat': 'qwen1-5-7b',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b',
    'Yi-34B-Chat': 'yi-34b',
    'DBRX-Instruct': 'dbrx',
  },
  parts: {
    Average_CN: { name: 'Chinese average', group: 'Language split' },
    Average_EN: { name: 'English average', group: 'Language split' },
    Language: { name: 'Language', group: 'Domain' },
    Language_CN: { name: 'Language (Chinese)', group: 'Domain' },
    Language_EN: { name: 'Language (English)', group: 'Domain' },
    Knowledge: { name: 'Knowledge', group: 'Domain' },
    Knowledge_CN: { name: 'Knowledge (Chinese)', group: 'Domain' },
    Knowledge_EN: { name: 'Knowledge (English)', group: 'Domain' },
    Reasoning: { name: 'Reasoning', group: 'Domain' },
    Reasoning_CN: { name: 'Reasoning (Chinese)', group: 'Domain' },
    Reasoning_EN: { name: 'Reasoning (English)', group: 'Domain' },
    Math: { name: 'Math', group: 'Domain' },
    Math_CN: { name: 'Math (Chinese)', group: 'Domain' },
    Math_EN: { name: 'Math (English)', group: 'Domain' },
    Code: { name: 'Code', group: 'Domain' },
    Code_CN: { name: 'Code (Chinese)', group: 'Domain' },
    Code_EN: { name: 'Code (English)', group: 'Domain' },
    Agent: { name: 'Agent', group: 'Domain' },
    Agent_CN: { name: 'Agent (Chinese)', group: 'Domain' },
    Agent_EN: { name: 'Agent (English)', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Record<string, TableRow[]>>(FEED);
    const overall = data.OverallTable ?? [];
    if (overall.length < 30) throw new Error(`Expected at least 30 CompassBench v1.2 rows, got ${overall.length}`);
    const sections = ['Subjective', 'Language', 'Knowledge', 'Reason', 'Math', 'Code', 'Agent'];
    const rows: LeaderboardRow[] = [];
    const details: NonNullable<Leaderboard['stats']> = {};
    const sameVersion = (row: TableRow, other: TableRow) =>
      ['model', 'chat_or_base', 'org', 'num', 'time', 'update_time'].every(key => row[key] === other[key]);
    for (const r of overall) {
      if (!r.model || typeof r.Average !== 'number' || !Number.isFinite(r.Average)) continue;
      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(r)) {
        if (k !== 'key' && k !== 'Average' && typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
      }
      // Match the exact release and update strings across sections without interpreting either as a run date.
      for (const section of sections) {
        const table = data[section + 'Table'];
        if (!table) throw new Error('Missing CompassBench section ' + section);
        const matches = table.filter(item => sameVersion(r, item));
        if (!matches.length && section === 'Subjective') continue;
        if (matches.length !== 1) throw new Error('Ambiguous CompassBench section for ' + r.model);
        const item = matches[0];
        for (const [key, value] of Object.entries(item)) {
          if (key === 'key' || typeof value !== 'number' || !Number.isFinite(value)) continue;
          if (section !== 'Subjective' && /^Average(?:_CN|_EN)?$/.test(key)) {
            const aggregate = (section === 'Reason' ? 'Reasoning' : section) + key.slice('Average'.length);
            if (r[aggregate] !== value) throw new Error('Conflicting CompassBench score for ' + aggregate);
            continue;
          }
          const name = section + ':' + key;
          metrics[name] = value;
          details[name] = { name: section + ' · ' + key.replaceAll('_', ' '), unit: 'score', better: 'higher' };
        }
      }
      const size = typeof r.num === 'string' && /^(\d+(?:\.\d+)?)B$/.exec(r.num.trim());
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: r.model.trim(),
        score: r.Average,
        setting: r.chat_or_base?.trim() || undefined,
        date: '2024-05-09',
        metrics,
      });
    }
    board.stats = details;
    return rows;
  },
};

export default board;
