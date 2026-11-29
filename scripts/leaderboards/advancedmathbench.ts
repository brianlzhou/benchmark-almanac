import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2607.11849';

const r2 = (v: number) => Math.round(v * 100) / 100;

function splitModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const m = s.match(/^(.+?)-(xhigh|high|medium|low)$/i);
  if (m) return { model: m[1], setting: m[2].toLowerCase() };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'advancedmathbench',
  url: 'https://arxiv.org/abs/2607.11849',
  feed: FEED,
  static: 'paper',
  terms: 'Main evaluation tables published in the AdvancedMathBench paper on arXiv (2607.11849).',
  headline: 'Weighted ProverBench proof accuracy across all 245 problems (200 Undergraduate and 45 Doctoral Qualifying Exam problems from Table 1), alongside VerifierBench Rough and Meta-Verification metrics and matched Doctoral QE generation and verification results from Table 4.',
  parts: {
    proverUG: { name: 'ProverBench Undergraduate (200)', group: 'ProverBench' },
    proverQE: { name: 'ProverBench Doctoral QE (45)', group: 'ProverBench' },
    verifierRoughF1: { name: 'VerifierBench Rough Balanced F1', group: 'VerifierBench' },
    verifierMetaF1: { name: 'VerifierBench Meta-Verification Balanced F1', group: 'VerifierBench' },
    qeGen: { name: 'Matched QE Generation', group: 'Matched QE subset' },
    qeMetaF1: { name: 'Matched QE Meta-Verification Balanced F1', group: 'Matched QE subset' },
  },
  stats: {
    verifierRoughTpr: { name: 'Rough verifier TPR', unit: '%', better: 'higher', note: 'True positive rate on VerifierBench Rough evaluation.' },
    verifierRoughTnr: { name: 'Rough verifier TNR', unit: '%', better: 'higher', note: 'True negative rate on VerifierBench Rough evaluation.' },
    verifierMetaTpr: { name: 'Meta-verification TPR', unit: '%', better: 'higher', note: 'True positive rate on VerifierBench Meta-Verification.' },
    verifierMetaTnr: { name: 'Meta-verification TNR', unit: '%', better: 'higher', note: 'True negative rate on VerifierBench Meta-Verification.' },
    qeMetaTpr: { name: 'Matched QE meta-verification TPR', unit: '%', better: 'higher', note: 'True positive rate on the matched Doctoral QE subset (Table 4).' },
    qeMetaTnr: { name: 'Matched QE meta-verification TNR', unit: '%', better: 'higher', note: 'True negative rate on the matched Doctoral QE subset (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);

    const tMain = ts.find(
      (t) =>
        t.length >= 12 &&
        t[0]?.some((c) => /ProverBench/i.test(c.text)) &&
        t[0]?.some((c) => /VerifierBench/i.test(c.text)),
    );
    const tQe = ts.find(
      (t) =>
        t.length >= 10 &&
        t[0]?.some((c) => /^Gen\.$/i.test(c.text)) &&
        t[0]?.some((c) => /Meta-Verification/i.test(c.text)),
    );

    if (!tMain) throw new Error('AdvancedMathBench Table 1 not found');

    const qeMap = new Map<string, Record<string, number>>();
    if (tQe) {
      for (let i = 2; i < tQe.length; i++) {
        const r = tQe[i];
        if (r.length < 5) continue;
        const name = r[0].text.trim();
        if (!name || /Spearman/i.test(name)) continue;
        const m: Record<string, number> = {};
        const gen = num(r[1].text);
        const tpr = num(r[2].text);
        const tnr = num(r[3].text);
        const f1 = num(r[4].text);
        if (gen !== undefined) m.qeGen = gen;
        if (tpr !== undefined) m.qeMetaTpr = tpr;
        if (tnr !== undefined) m.qeMetaTnr = tnr;
        if (f1 !== undefined) m.qeMetaF1 = f1;
        qeMap.set(name, m);
      }
    }

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;
    for (let i = 3; i < tMain.length; i++) {
      const r = tMain[i];
      const rawName = r[0]?.text.trim() ?? '';
      if (/^Proprietary/i.test(rawName)) { isOpen = false; continue; }
      if (/^Open-source/i.test(rawName)) { isOpen = true; continue; }
      if (r.length < 9 || !rawName) continue;

      const ug = num(r[1].text);
      const qe = num(r[2].text);
      if (ug === undefined || qe === undefined) continue;

      const { model, setting } = splitModel(rawName);
      const score = r2((200 * ug + 45 * qe) / 245);
      const metrics: Record<string, number> = {
        proverUG: ug,
        proverQE: qe,
      };
      const cols: [string, number][] = [
        ['verifierRoughTpr', 3],
        ['verifierRoughTnr', 4],
        ['verifierRoughF1', 5],
        ['verifierMetaTpr', 6],
        ['verifierMetaTnr', 7],
        ['verifierMetaF1', 8],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx].text);
        if (v !== undefined) metrics[k] = v;
      }

      const qeExtra = qeMap.get(rawName);
      if (qeExtra) Object.assign(metrics, qeExtra);

      const row: LeaderboardRow = { model, score, metrics };
      if (setting) row.setting = setting;
      if (isOpen !== undefined) row.open = isOpen;
      rows.push(row);
    }
    return rows;
  },
};

export default board;
