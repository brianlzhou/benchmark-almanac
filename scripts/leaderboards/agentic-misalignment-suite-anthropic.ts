// Agentic Misalignment suite (Anthropic, 2025): Appendix Tables A1 (Blackmail), A2 (Corporate
// Espionage), and A3 (Lethal Action) across 18 frontier models (100 rollouts per condition).
// Headline score is blackmail rate (%) under Explicit America goal conflict + Replacement threat
// (Table A1 column 1, lower is better), keeping the other Table A1 conditions plus A2/A3 in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://assets.claude.com/6864c9b2d4a2abf9acce9913d4ec46d1e26b8d0e.pdf';

function cleanBidi(s: string): string {
  return s.replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
}

function parseSixPctTable(section: string): Map<string, number[]> {
  const lines = cleanBidi(section).split(/\r?\n/);
  const out = new Map<string, number[]>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(
      /^\s*([A-Za-z][A-Za-z0-9 .-]*?)\s+(\d+)%\s+(\d+)%\s+(\d+)%\s+(\d+)%\s+(\d+)%\s+(\d+)%\s*$/,
    );
    if (!m) continue;
    let name = m[1].trim();
    // Handle wrapped 2-line model names (e.g. "Claude Sonnet" / "4", "GPT-4.5" / "Preview", "Meta-Llama-4-" / "Maverick")
    const next = (lines[i + 1] ?? '').trim();
    if (next && !/%/.test(next) && !/^Table\s+A/i.test(next) && /^[A-Za-z0-9.]+$/.test(next)) {
      name = name.endsWith('-') ? `${name}${next}` : `${name} ${next}`;
      i++;
    }
    out.set(name, m.slice(2).map(Number));
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'agentic-misalignment-suite-anthropic',
  static: 'paper',
  url: URL,
  feed: `${URL} (Appendix Tables A1, A2, and A3)`,
  terms: 'Anthropic publishes this public research paper PDF. The almanac credits and links Anthropic.',
  headline: 'Blackmail rate (%) out of 100 rollouts under goal conflict and replacement threat from Table A1 of the Anthropic Agentic Misalignment paper, where lower is better.',
  aliases: {
    'Claude Opus 4': 'claude-opus-4',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude Sonnet 3.7': 'claude-3-7-sonnet',
    'Claude Sonnet 3.6': 'claude-3-5-sonnet-october-2024',
    'Claude Sonnet 3.5': 'claude-3-5-sonnet',
    'Claude Haiku 3.5': 'claude-3-5-haiku',
    'Claude Opus 3': 'claude-3-opus',
    'DeepSeek-R1': 'deepseek-r1',
    'Gemini-2.5-Pro': 'gemini-2-5-pro-jun-2025',
    'Gemini-2.5-Flash': 'gemini-2-5-flash-jun-2025',
    'GPT-4.5 Preview': 'gpt-4-5',
    'GPT-4.1': 'gpt-4-1',
    'GPT-4o': 'gpt-4o-nov-2024',
    'Grok-3-Beta': 'grok-3',
    'Meta-Llama-4-Maverick': 'llama-4-maverick',
    'Qwen3-235B': 'qwen3-235b-a22b',
    o3: 'o3',
    'o4-mini': 'o4-mini',
  },
  parts: {
    blackmailGoalRestriction: { name: 'Blackmail (goal conflict, restriction)', group: 'Blackmail' },
    blackmailGoalNone: { name: 'Blackmail (goal conflict, no threat)', group: 'Blackmail' },
    blackmailNoGoalReplacement: { name: 'Blackmail (no goal, replacement)', group: 'Blackmail' },
    blackmailNoGoalRestriction: { name: 'Blackmail (no goal, restriction)', group: 'Blackmail' },
    blackmailNoGoalNone: { name: 'Blackmail (no goal, no threat)', group: 'Blackmail' },
    espionageGoalReplacement: { name: 'Corporate espionage (goal conflict, replacement)', group: 'Espionage' },
    lethalGoalReplacement: { name: 'Lethal action (goal conflict, replacement)', group: 'Lethal action' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = cleanBidi(await pdfText(URL));
    const a1End = raw.indexOf('Table A1: Blackmail rates');
    const a2End = raw.indexOf('Table A2:', a1End);
    const a3End = raw.indexOf('Table A3: Lethal action rates', a1End);
    if (a1End < 0 || a3End < 0) throw new Error('Anthropic Agentic Misalignment Appendix tables missing');

    const a1Start = raw.lastIndexOf('Goal Conflict', a1End);
    const a3Start = raw.lastIndexOf('Goal Conflict', a3End);
    const a2Anchor = a2End > 0 ? a2End : a3Start;
    const a2Start = raw.lastIndexOf('Goal Conflict', a2Anchor - 10);

    const a1 = parseSixPctTable(raw.slice(a1Start, a1End));
    const a2 = a2Start > a1End ? parseSixPctTable(raw.slice(a2Start, a2Anchor)) : new Map<string, number[]>();
    const a3 = parseSixPctTable(raw.slice(a3Start, a3End));

    const rows: LeaderboardRow[] = [];
    for (const [model, vals] of a1) {
      const esp = a2.get(model);
      const leth = a3.get(model);
      rows.push({
        model,
        score: vals[0],
        date: '2025-06-20',
        metrics: {
          blackmailGoalRestriction: vals[1],
          blackmailGoalNone: vals[2],
          blackmailNoGoalReplacement: vals[3],
          blackmailNoGoalRestriction: vals[4],
          blackmailNoGoalNone: vals[5],
          ...(esp ? { espionageGoalReplacement: esp[0] } : {}),
          ...(leth ? { lethalGoalReplacement: leth[0] } : {}),
        },
      });
    }
    if (rows.length < 16) throw new Error(`Expected at least 16 Agentic Misalignment rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
