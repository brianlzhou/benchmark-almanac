import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.23.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Llama 3.1 405B': 'Llama 3.1-405B',
  'Claude 3.5 Haiku': 'Claude 3.5 Haiku',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'Llama 4 Maverick': 'Llama 4 Maverick',
  'Qwen 2.5 72B': 'Qwen2.5-72B-Instruct',
  'Llama 3.3 70B': 'Llama-3.3-70B-Instruct',
  'Mistral Small': 'Mistral Small (version unspecified)',
  'Llama 4 S 17B': 'Llama 4 Scout',
  'DeepSeek C 33B': 'DeepSeek Coder 33B',
  'Qwen 3 8B': 'Qwen3-8B',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Granite 3.3 8B': 'Granite-3.3-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'polysql',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.23/',
  feed: FEED,
  terms: 'Table 5 from the PolySQL EMNLP 2026 paper (2026.emnlp-main.23, ACL Anthology, CC BY 4.0).',
  parts: {
    sqlite: { name: 'SQLite', group: 'Dialect', unit: '%' },
    postgres: { name: 'PostgreSQL', group: 'Dialect', unit: '%' },
    mysql: { name: 'MySQL', group: 'Dialect', unit: '%' },
    snowflake: { name: 'Snowflake', group: 'Dialect', unit: '%' },
    bigquery: { name: 'BigQuery', group: 'Dialect', unit: '%' },
    clickhouse: { name: 'ClickHouse', group: 'Dialect', unit: '%' },
  },
  stats: {
    drs: { name: 'Dialect Robustness Score (DRS)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 5:\s*Multi-Dialect Execution Accuracy/, /6\s+Related Work|rors, achieving/, 3500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(Number(m[8]), 1),
        metrics: {
          sqlite: round(Number(m[2]), 1),
          postgres: round(Number(m[3]), 1),
          mysql: round(Number(m[4]), 1),
          snowflake: round(Number(m[5]), 1),
          bigquery: round(Number(m[6]), 1),
          clickhouse: round(Number(m[7]), 1),
          drs: round(Number(m[9]), 2),
        },
      });
    }

    if (rows.length < 16) throw new Error(`polysql: expected 16 rows from Table 5, got ${rows.length}`);
    return rows;
  },
};

export default board;
