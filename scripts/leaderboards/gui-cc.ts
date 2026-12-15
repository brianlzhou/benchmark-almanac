import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.371.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT Image 2': 'GPT-Image-2',
  'Flux.2-dev': 'FLUX.2 [dev]',
  'Qwen-Image-Edit-2511': 'Qwen-Image-Edit (2511)',
};

const board: Leaderboard = {
  benchmark: 'gui-cc',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.371/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the GUI-CC Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall offline reference-action track score (%) averaged across all ten GUI world-model metrics (Table 2), with the online agent-loop track Overall score (Table 3) in stats.',
  parts: {
    ele: { name: 'UI Element Alignment (Sele)', group: 'Transition Fidelity', unit: '%' },
    lay: { name: 'Layout Integrity (Slay)', group: 'Transition Fidelity', unit: '%' },
    sig: { name: 'SigLIP Similarity (Ssig)', group: 'Transition Fidelity', unit: '%' },
    dino: { name: 'DINO Similarity (Sdino)', group: 'Transition Fidelity', unit: '%' },
    ad: { name: 'Action Adherence (Sad)', group: 'Transition Plausibility', unit: '%' },
    id: { name: 'Action Identifiability (Sid)', group: 'Transition Plausibility', unit: '%' },
    use: { name: 'GUI State Usability (Suse)', group: 'Transition Plausibility', unit: '%' },
    cp: { name: 'State and Context Persistence (Scp)', group: 'Contextual Consistency', unit: '%' },
    rd: { name: 'Rollout Dynamics (Srd)', group: 'Contextual Consistency', unit: '%' },
    rap: { name: 'Reference-Action Progress (Srap)', group: 'Task Progress', unit: '%' },
  },
  stats: {
    onlineOverall: { name: 'Online Agent-Loop Overall (Table 3)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Code \/ HTML-output world models/, /Table 2:\s*Offline reference-action/, 4500);
    const t3 = sliceBetween(text, /Table 2:\s*Offline reference-action[\s\S]{0,2000}?Code \/ HTML-output world models|1\s+GPT-5\.5\s+w\/ history\s+89\.5/, /Table 3:\s*Online agent-loop/, 4000);

    const onlineMap = new Map<string, number>();
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*\d+\s+([A-Za-z][A-Za-z0-9.\- ]+?)\s+(w\/o? history)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      onlineMap.set(`${cleanCell(m[1])}|${m[2]}`, Number(m[9]));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*\d+\s+([A-Za-z][A-Za-z0-9.\- ]+?)\s+(w\/o? history)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const setting = m[2];
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(3, 14).map(Number);
      const online = onlineMap.get(`${raw}|${setting}`);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        setting,
        score: v[10],
        metrics: {
          ele: v[0],
          lay: v[1],
          sig: v[2],
          dino: v[3],
          ad: v[4],
          id: v[5],
          use: v[6],
          cp: v[7],
          rd: v[8],
          rap: v[9],
          ...(online !== undefined ? { onlineOverall: online } : {}),
        },
      });
    }
    if (rows.length < 18) throw new Error(`GUI-CC Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
