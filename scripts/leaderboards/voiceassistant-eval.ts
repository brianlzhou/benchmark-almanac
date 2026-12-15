import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, isoDate, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://mathllm.github.io/VoiceAssistantEval/#leaderboard';
const FEED = 'https://mathllm.github.io/VoiceAssistantEval/';

const board: Leaderboard = {
  benchmark: 'voiceassistant-eval',
  url: URL,
  feed: FEED,
  headline: 'Overall average score across Listening, Speaking, and Viewing for multimodal voice assistants with complete scores across all three tracks.',
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Baichuan-Omni-1d5': 'baichuan-omni-1-5',
  },
  parts: {
    listening: { name: 'Listening', group: 'Track' },
    speaking: { name: 'Speaking', group: 'Track' },
    viewing: { name: 'Viewing', group: 'Track' },
    listening_general: { name: 'Listening General', group: 'Listening' },
    listening_music: { name: 'Listening Music', group: 'Listening' },
    listening_sound: { name: 'Listening Sound', group: 'Listening' },
    listening_speech: { name: 'Listening Speech', group: 'Listening' },
    speaking_assistant: { name: 'Speaking Assistant', group: 'Speaking' },
    speaking_emotion: { name: 'Speaking Emotion', group: 'Speaking' },
    speaking_if: { name: 'Speaking Instruction Following', group: 'Speaking' },
    speaking_multi_round: { name: 'Speaking Multi-Round', group: 'Speaking' },
    speaking_reasoning: { name: 'Speaking Reasoning', group: 'Speaking' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html);
    const main = allTables.find((t) => t[0]?.some((c) => /^Overall$/i.test(c.text)) && t[0]?.some((c) => /Listening/i.test(c.text)));
    if (!main) throw new Error('VoiceAssistant-Eval overview table not found');

    const detail = allTables.find((t) => t[0]?.some((c) => /Listening General/i.test(c.text)));
    const detailByModel = new Map<string, Record<string, number>>();
    if (detail) {
      const detailCols: [string, number][] = [
        ['listening_general', 5],
        ['listening_music', 6],
        ['listening_sound', 7],
        ['listening_speech', 8],
        ['speaking_assistant', 9],
        ['speaking_emotion', 10],
        ['speaking_if', 11],
        ['speaking_multi_round', 12],
        ['speaking_reasoning', 13],
      ];
      for (const r of detail.slice(1)) {
        if (r.length < 14) continue;
        const m = cleanModelName(r[1].text);
        const rec: Record<string, number> = {};
        for (const [k, idx] of detailCols) {
          const v = num(r[idx]?.text);
          if (v !== undefined) rec[k] = v;
        }
        detailByModel.set(m, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      if (r.length < 8) continue;
      const name = cleanModelName(r[1].text);
      const score = num(r[4]?.text);
      // Skip audio-only models whose Overall score is "-" because they are not evaluated on Viewing
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const listening = num(r[5]?.text);
      const speaking = num(r[6]?.text);
      const viewing = num(r[7]?.text);
      if (listening !== undefined) metrics.listening = listening;
      if (speaking !== undefined) metrics.speaking = speaking;
      if (viewing !== undefined) metrics.viewing = viewing;
      Object.assign(metrics, detailByModel.get(name) ?? {});

      const row: LeaderboardRow = {
        model: guardSnapshot(name),
        score,
        metrics,
      };
      const date = isoDate(r[3]?.text);
      if (date) row.date = date;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No VoiceAssistant-Eval rows parsed');
    return rows;
  },
};

export default board;
