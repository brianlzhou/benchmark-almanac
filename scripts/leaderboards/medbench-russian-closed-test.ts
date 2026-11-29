import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://medbench.ru/';

interface MedSub {
  modelName?: string;
  modelUrl?: string;
  teamName?: string;
  uploadDate?: string;
  resultRuMedDaNet?: number;
  resultRuMedNLI?: number;
  resultRuMedTest?: number;
  resultECG2Pathology?: number;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'medbench-russian-closed-test',
  url: `${URL}#leaderboard`,
  feed: `${URL} (__NEXT_DATA__ leaderboard submissions)`,
  terms: 'Public leaderboard data published on medbench.ru.',
  headline: 'Mean across the four Russian medical tasks on MedBench (RuMedDaNet, RuMedNLI, RuMedTest and ECG2Pathology), matching the leaderboard ranking.',
  notModels: /^(Human|Naive)$/i,
  aliases: {
    'text-davinci-003': 'davinci-003',
  },
  parts: {
    ruMedDaNet: 'RuMedDaNet',
    ruMedNLI: 'RuMedNLI',
    ruMedTest: 'RuMedTest',
    ecg2Pathology: 'ECG2Pathology',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!match) throw new Error('__NEXT_DATA__ missing on medbench.ru');
    const data = JSON.parse(match[1]) as { props?: { pageProps?: { subs?: MedSub[] } } };
    const subs = data.props?.pageProps?.subs ?? [];
    if (!subs.length) throw new Error('No MedBench submissions found');

    const rows: LeaderboardRow[] = [];
    for (const s of subs) {
      const model = s.modelName?.trim();
      if (!model) continue;
      const d = s.resultRuMedDaNet;
      const n = s.resultRuMedNLI;
      const t = s.resultRuMedTest;
      const e = s.resultECG2Pathology;
      if (typeof d !== 'number' || typeof n !== 'number' || typeof t !== 'number' || typeof e !== 'number') continue;

      const score = r2((d + n + t + e) / 4);
      const metrics: Record<string, number> = {
        ruMedDaNet: d,
        ruMedNLI: n,
        ruMedTest: t,
        ecg2Pathology: e,
      };
      const row: LeaderboardRow = { model, score, metrics };
      if (s.uploadDate && /^\d{4}-\d{2}-\d{2}$/.test(s.uploadDate)) row.date = s.uploadDate;
      if (s.teamName?.trim()) row.submitter = s.teamName.trim();
      if (s.modelUrl && /^https?:\/\//.test(s.modelUrl)) row.link = s.modelUrl;
      rows.push(row);
    }
    return rows;
  },
};

export default board;
