// WANLP 2022 Arabic Propaganda Shared Task, read from the official organizers' public Google Sheet CSV.
// Headline score is Subtask 1 micro F1 (0 to 1, official ranking metric); keeps Subtask 1 macro F1 and Subtask 2 micro F1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://docs.google.com/spreadsheets/d/1Iu544EkD-i2QRtsiNO-PcvH1voI0mh55MtMvgqeTOIM/edit?usp=sharing';
const FEED = 'https://docs.google.com/spreadsheets/d/1Iu544EkD-i2QRtsiNO-PcvH1voI0mh55MtMvgqeTOIM/gviz/tq?tqx=out:csv';

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

const board: Leaderboard = {
  benchmark: 'wanlp-2022-arabic-propaganda',
  url: SITE,
  feed: FEED,
  notModels: /^Baseline\s*\(Random\)$/i,
  terms: 'Public WANLP 2022 shared task leaderboard sheet published by the task organizers. The almanac credits and links the sheet.',
  parts: {
    subtask1MacroF1: { name: 'Subtask 1 Macro F1' },
    subtask2MicroF1: { name: 'Subtask 2 Micro F1' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const lines = csv.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 3) throw new Error('WANLP 2022 leaderboard CSV empty');

    const subtask2ByTeam = new Map<string, number>();
    for (const line of lines.slice(1)) {
      const cols = parseCsvLine(line);
      const t2 = (cols[7] ?? '').replace(/\s+/g, ' ').trim();
      const s2 = Number(cols[8]);
      if (t2 && Number.isFinite(s2)) subtask2ByTeam.set(t2.toLowerCase(), s2);
    }

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const line of lines.slice(1)) {
      const cols = parseCsvLine(line);
      const team = (cols[1] ?? '').replace(/\s+/g, ' ').trim();
      const macro = Number(cols[2]);
      const micro = Number(cols[3]);
      if (!team || !Number.isFinite(micro)) continue;
      if (seen.has(team.toLowerCase())) continue;
      seen.add(team.toLowerCase());
      const s2 = subtask2ByTeam.get(team.toLowerCase());
      const metrics: Record<string, number> = {};
      if (Number.isFinite(macro)) metrics.subtask1MacroF1 = macro;
      if (s2 != null) metrics.subtask2MicroF1 = s2;
      rows.push({
        model: team,
        ...(cols[0] ? { submitter: cols[0] } : {}),
        score: micro,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('WANLP 2022 parsed 0 rows');
    return rows;
  },
};

export default board;
