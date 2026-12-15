// EnterpriseOps-Gym 1.1: ServiceNow AI Research static report tables (Table 0 closed-weight models and Table 1 open-weight models).
// All numbers are pass@1 (%) averaged over three runs across CSM, ITSM, and HR workflows (296 total).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://servicenow-ai-enterpriseops-gym-v1-1.static.hf.space/index.html';

const OPEN_WEIGHT_SETTINGS: Record<string, [string, string, string]> = {
  'Qwen3.8-27B': ['low thinking', 'medium thinking', 'xhigh thinking'],
  'DeepSeek-V4-Flash': ['low thinking', 'high thinking', 'max thinking'],
};

const CLOSED_SETTINGS: [string, string, string] = ['low thinking', 'medium thinking', 'high thinking'];

const board: Leaderboard = {
  benchmark: 'enterpriseops-gym-1-1',
  url: URL,
  feed: URL,
  terms: 'Public report hosted on Hugging Face Spaces by ServiceNow AI Research. Robots.txt allows all paths and scores are credited to ServiceNow AI Research.',
  headline: 'Overall pass@1 (%) averaged across CSM, ITSM, and HR workflows over three runs per thinking budget.',
  parts: {
    csm: 'CSM',
    itsm: 'ITSM',
    hr: 'HR',
  },
  aliases: {
    'GPT 6.1 Sol': 'gpt-6-1-sol',
    'Gemini Flash 3.8': 'gemini-3-8-flash',
    'Claude Opus 5.5': 'claude-opus-5-5',
    'GPT 5.6 Sol': 'gpt-5-6-sol',
    'Claude Sonnet 5.5': 'claude-sonnet-5-5',
    'Gemini Flash 3.5': 'gemini-3-5-flash',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'GPT 5.6 Terra': 'gpt-5-6-terra',
    'Claude Haiku 5.5': 'claude-haiku-5-5',
    'GPT 5.6 Luna': 'gpt-5-6-luna',
    'Qwen3.8-27B': 'qwen-3-8-27b',
    'DeepSeek-V4-Flash': 'deepseek-v4-flash',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const scoreTables = allTables.filter((t) =>
      t[0]?.some((c) => c.text.trim() === 'Model') &&
      t[0]?.some((c) => c.text.trim() === 'Overall') &&
      t[1]?.length === 12,
    );
    if (scoreTables.length < 2) {
      throw new Error(`Expected 2 EnterpriseOps-Gym 1.1 domain score tables, got ${scoreTables.length}`);
    }
    const rows: LeaderboardRow[] = [];
    for (let ti = 0; ti < 2; ti++) {
      for (const r of scoreTables[ti].slice(2)) {
        if (r.length < 13) continue;
        const model = r[0].text.trim();
        if (!model) continue;
        const vals = r.slice(1, 13).map((c) => num(c.text));
        if (vals.some((v) => v === undefined)) {
          throw new Error(`Missing numeric cell for ${model}`);
        }
        const settings = ti === 0 ? CLOSED_SETTINGS : (OPEN_WEIGHT_SETTINGS[model] ?? CLOSED_SETTINGS);
        for (let i = 0; i < 3; i++) {
          rows.push({
            model,
            setting: settings[i],
            score: vals[9 + i]!,
            metrics: {
              csm: vals[i]!,
              itsm: vals[3 + i]!,
              hr: vals[6 + i]!,
            },
          });
        }
      }
    }
    return checked(rows, 30);
  },
};

export default board;
