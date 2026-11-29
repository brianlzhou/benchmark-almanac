import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.19478';

function cleanModel(raw: string): string {
  return raw
    .replace(/\s*\(\s*\d{4}[a-z]?\s*\)\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const norm = (s: string) => cleanModel(s).toLowerCase().replace(/[^a-z0-9]+/g, '');

const board: Leaderboard = {
  benchmark: 'mmbench-gui',
  url: 'https://arxiv.org/abs/2507.19478',
  feed: FEED,
  static: 'paper',
  terms: 'Evaluation tables published in the MMBench-GUI paper on arXiv (2507.19478).',
  headline: 'Weighted average accuracy on L2 GUI Element Grounding across Windows, macOS, Linux, iOS, Android and Web (Table 6), joined with L1 Content Understanding (Table 5), L3 Task Automation (Table 7) and L4 Task Collaboration (Table 8) scores for models evaluated across levels.',
  aliases: {
    'Claude-3.7': 'claude-3-7-sonnet',
    'Qwen-Max-VL': 'qwen-vl-max',
  },
  parts: {
    winBasic: { name: 'Windows (Basic)', group: 'L2 Element Grounding' },
    winAdv: { name: 'Windows (Advanced)', group: 'L2 Element Grounding' },
    macBasic: { name: 'macOS (Basic)', group: 'L2 Element Grounding' },
    macAdv: { name: 'macOS (Advanced)', group: 'L2 Element Grounding' },
    linBasic: { name: 'Linux (Basic)', group: 'L2 Element Grounding' },
    linAdv: { name: 'Linux (Advanced)', group: 'L2 Element Grounding' },
    iosBasic: { name: 'iOS (Basic)', group: 'L2 Element Grounding' },
    iosAdv: { name: 'iOS (Advanced)', group: 'L2 Element Grounding' },
    andBasic: { name: 'Android (Basic)', group: 'L2 Element Grounding' },
    andAdv: { name: 'Android (Advanced)', group: 'L2 Element Grounding' },
    webBasic: { name: 'Web (Basic)', group: 'L2 Element Grounding' },
    webAdv: { name: 'Web (Advanced)', group: 'L2 Element Grounding' },
    l1Easy: { name: 'L1 Content Understanding (Easy)', group: 'Other levels' },
    l1Medium: { name: 'L1 Content Understanding (Medium)', group: 'Other levels' },
    l1Hard: { name: 'L1 Content Understanding (Hard)', group: 'Other levels' },
    l3Sr15: { name: 'L3 Task Automation SR (15 steps)', group: 'Other levels' },
    l3Eqa15: { name: 'L3 Task Automation EQA (15 steps)', group: 'Other levels' },
    l3Sr50: { name: 'L3 Task Automation SR (50 steps)', group: 'Other levels' },
    l3Eqa50: { name: 'L3 Task Automation EQA (50 steps)', group: 'Other levels' },
    l4Sr15: { name: 'L4 Task Collaboration SR (15 steps)', group: 'Other levels' },
    l4Eqa15: { name: 'L4 Task Collaboration EQA (15 steps)', group: 'Other levels' },
    l4Sr50: { name: 'L4 Task Collaboration SR (50 steps)', group: 'Other levels' },
    l4Eqa50: { name: 'L4 Task Collaboration EQA (50 steps)', group: 'Other levels' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);

    const l1 = ts.find(
      (t) => t.length >= 20 && t[0]?.[0]?.text === 'Model' && t.some((r) => /Easy Level/i.test(r[0]?.text ?? '')),
    );
    const l2 = ts.find(
      (t) =>
        t.length >= 12 &&
        t[0]?.[0]?.text === 'Model' &&
        t[1]?.[0]?.text === 'Basic' &&
        t.some((r) => /UI-TARS-72B-DPO/.test(r[0]?.text ?? '')),
    );
    const l3 = ts.find(
      (t) =>
        t.length >= 16 &&
        t[0]?.[0]?.text === 'Model' &&
        t[1]?.[0]?.text === 'SR' &&
        t.some((r) => r[0]?.text.includes('UI-TARS-72B-DPO') && num(r[11]?.text) === 23.27),
    );
    const l4 = ts.find(
      (t) =>
        t.length >= 16 &&
        t[0]?.[0]?.text === 'Model' &&
        t[1]?.[0]?.text === 'SR' &&
        t.some((r) => r[0]?.text.includes('UI-TARS-72B-DPO') && num(r[11]?.text) === 5.53),
    );

    if (!l2) throw new Error('MMBench-GUI L2 table not found');

    const extra = new Map<string, Record<string, number>>();
    const put = (model: string, k: string, v: number | undefined) => {
      if (v === undefined) return;
      const key = norm(model);
      const cur = extra.get(key) ?? {};
      cur[k] = v;
      extra.set(key, cur);
    };

    if (l1) {
      let level: 'Easy' | 'Medium' | 'Hard' | undefined;
      for (const r of l1) {
        const label = r[0]?.text ?? '';
        if (/Easy Level/i.test(label)) { level = 'Easy'; continue; }
        if (/Medium Level/i.test(label)) { level = 'Medium'; continue; }
        if (/Hard Level/i.test(label)) { level = 'Hard'; continue; }
        if (!level || r.length < 8) continue;
        put(label, `l1${level}`, num(r[7].text));
      }
    }

    const parseSrEqa = (tbl: { text: string }[][] | undefined, prefix: 'l3' | 'l4') => {
      if (!tbl) return;
      let steps: '15' | '50' | undefined;
      for (const r of tbl) {
        const label = r[0]?.text ?? '';
        if (/Max Step=15/i.test(label)) { steps = '15'; continue; }
        if (/Max Step=50/i.test(label)) { steps = '50'; continue; }
        if (!steps || r.length < 13) continue;
        put(label, `${prefix}Sr${steps}`, num(r[11].text));
        put(label, `${prefix}Eqa${steps}`, num(r[12].text));
      }
    };
    parseSrEqa(l3, 'l3');
    parseSrEqa(l4, 'l4');

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < l2.length; i++) {
      const r = l2[i];
      if (r.length < 14) continue;
      const model = cleanModel(r[0].text);
      const score = num(r[13].text);
      if (!model || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['winBasic', 1],
        ['winAdv', 2],
        ['macBasic', 3],
        ['macAdv', 4],
        ['linBasic', 5],
        ['linAdv', 6],
        ['iosBasic', 7],
        ['iosAdv', 8],
        ['andBasic', 9],
        ['andAdv', 10],
        ['webBasic', 11],
        ['webAdv', 12],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx].text);
        if (v !== undefined) metrics[k] = v;
      }
      const ex = extra.get(norm(model));
      if (ex) Object.assign(metrics, ex);

      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
