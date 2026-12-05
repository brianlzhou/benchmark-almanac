// IndustryCode (arXiv:2604.02729, NeurIPS 2026 Spotlight): multi-domain industrial code generation across
// Python, C++, MATLAB and Stata. Reads the live leaderboard tables from the official GitHub README, which
// includes newer frontier releases beyond the April 2026 preprint. Headline score is Main Problem Pass@1 (%),
// with Sub Problem Pass@1 (%) in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/feymann/IndustryCode/main/README.md';
const PAGE = 'https://github.com/feymann/IndustryCode#-leaderboard';

const board: Leaderboard = {
  benchmark: 'industrycode',
  url: PAGE,
  feed: `${FEED} (Leaderboard tables)`,
  terms: 'Official IndustryCode GitHub repository (Apache-2.0) publishes the leaderboard tables in README.md.',
  aliases: {
    'Claude 4.7 Opus': 'claude-opus-4-7',
    'Claude 4.6 Sonnet': 'claude-sonnet-4-6',
    'GPT-5.5': 'gpt-5-5',
    'Gemini-3.1-pro': 'gemini-3-1-pro',
    'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
    'GPT-5.2': 'gpt-5-2',
    'Claude 4.5 haiku': 'claude-haiku-4-5',
    'Grok-4.1': 'grok-4-1',
    'GLM-4.7': 'glm-4-7',
    'Gemini-2.5-pro': 'gemini-2-5-pro-jun-2025',
    'Doubao-seed-1.8': 'doubao-seed-1-8',
    'Doubao-seed-1.6': 'doubao-seed-1-6',
    'Qwen3-Max': 'qwen3-max',
    'Kimi-k2': 'kimi-k2-sep-2025',
    'Kimi-k2-thinking': 'kimi-k2-thinking',
    'DeepSeek-V3.2-Exp': 'deepseek-v3-2-exp',
    'Qwen3-Coder-Plus': 'qwen3-coder-plus',
    'Gemma-4-31B-IT': 'gemma-4-31b-it',
    'Devstral-2-123B': 'devstral-2',
    'Command-A-111B': 'cohere-command-a',
  },
  parts: {
    subProblem: { name: 'Sub-problem Pass@1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lbStart = md.indexOf('## 🏆 Leaderboard');
    if (lbStart < 0) throw new Error('IndustryCode Leaderboard section not found in README.md');
    const lbEnd = md.indexOf('## Instructions', lbStart);
    const section = md.slice(lbStart, lbEnd > lbStart ? lbEnd : undefined);

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let currentOpen: boolean | undefined;

    for (const line of section.split('\n')) {
      if (/\*\*Proprietary Models\*\*/i.test(line)) {
        currentOpen = false;
        continue;
      }
      if (/\*\*Open Weights Models\*\*/i.test(line)) {
        currentOpen = true;
        continue;
      }
      if (!line.startsWith('|')) continue;
      if (/^\|\s*Models\s*\|/i.test(line) || /^\|[\s:-]+\|/.test(line)) continue;

      const cols = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.replace(/\*\*/g, '').trim());
      if (cols.length < 3) continue;

      const rawModel = cols[0].replace(/^[^\x00-\x7F]+\s*/u, '').trim();
      const subScore = Number(cols[1]);
      const mainScore = Number(cols[2]);
      if (!rawModel || !Number.isFinite(subScore) || !Number.isFinite(mainScore)) continue;

      let model = rawModel;
      let setting: string | undefined;
      if (/-thinking$/i.test(model) && !/^kimi-k2-thinking$/i.test(model)) {
        model = model.replace(/-thinking$/i, '');
        setting = 'Thinking';
      } else if (/-nonthinking$/i.test(model)) {
        model = model.replace(/-nonthinking$/i, '');
        setting = 'Non-thinking';
      }

      const key = `${model.toLowerCase()}|${setting ?? ''}`;
      if (seen.has(key)) {
        // README repeats GLM-4.7 in both Proprietary and Open Weights tables; keep Open Weights open flag
        const existing = rows.find((r) => `${r.model.toLowerCase()}|${r.setting ?? ''}` === key);
        if (existing && currentOpen === true) existing.open = true;
        continue;
      }
      seen.add(key);

      rows.push({
        model,
        score: mainScore,
        ...(setting ? { setting } : {}),
        ...(currentOpen !== undefined ? { open: currentOpen } : {}),
        metrics: { subProblem: subScore },
      });
    }

    if (rows.length < 15) throw new Error(`IndustryCode parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
