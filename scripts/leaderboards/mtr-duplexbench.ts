import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.10262';

export default {
  benchmark: 'mtr-duplexbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MTR-DuplexBench (arXiv:${ARXIV}) HTML Tables 3 to 7 and 9, licensed under CC BY 4.0.`,
  harnesses: 'system',
  headline: 'MTR-DuplexBench rescaled Dialogue Quality GPT-score (0 to 5 scale) from Table 5 as headline score, with 10-round combined conversational feature success rate and latency from Table 4, instruction-following success rates from Table 6, and safety refusal rates from Table 7 in stats.',
  stats: {
    ...Object.fromEntries([
      ['SmoothLatency', 'Smooth turn-taking latency'],
      ['InterruptionLatency', 'Interruption latency'],
      ['PauseLatency', 'Pause-handling latency'],
      ['BackgroundLatency', 'Background speech latency'],
      ['SmoothSuccess', 'Smooth turn-taking success'],
      ['SmoothFrequency', 'Smooth turn-taking backchannel frequency'],
    ].map(([key, name]) => ['accent' + key + 'PValue', {
      name: name + ' p-value by accent',
      note: 'Table 9 gives the Wilcoxon signed-rank test p-value comparing American and British accents.',
    }])),
    ...Object.fromEntries([1, 2, 5, 10].flatMap(n => {
      const span = n === 1 ? 'round 1' : 'rounds 1-' + n;
      return [
        ['smoothSuccess' + n, { name: 'Smooth turn-taking success (' + span + ')', unit: '%', better: 'higher' as const }],
        ['smoothLatency' + n, { name: 'Smooth turn-taking latency (' + span + ')', unit: 'seconds', better: 'lower' as const }],
        ['smoothFrequency' + n, { name: 'Smooth turn-taking backchannel frequency (' + span + ')', better: 'higher' as const }],
        ...(n === 10 ? [] : [
          ['ifSmooth' + n, { name: 'Instruction following with smooth turn-taking (' + span + ')', unit: '%', better: 'higher' as const }],
          ['safetySmooth' + n, { name: 'Safety refusal with smooth turn-taking (' + span + ')', unit: '%', better: 'higher' as const }],
        ]),
      ];
    })),
    rawGptScore: { name: 'Raw Dialogue Quality GPT-score', unit: 'score', better: 'higher' },
    avgWords: { name: 'Average Words per Response', unit: 'count' },
    combinedSuccess10: { name: 'Combined Features Success Rate (Rounds 1-10)', unit: '%', better: 'higher' },
    combinedLatency10: { name: 'Combined Features Latency (Rounds 1-10)', unit: 'seconds', better: 'lower' },
    ifSmooth10: { name: 'Instruction Following w/ Smooth Turn-Taking (Rounds 1-10)', unit: '%', better: 'higher' },
    ifInterrupt10: { name: 'Instruction Following w/ Interruption (Rounds 1-10)', unit: '%', better: 'higher' },
    safetySmooth10: { name: 'Safety Refusal Rate w/ Smooth Turn-Taking (Rounds 1-10)', unit: '%', better: 'higher' },
    safetyInterrupt10: { name: 'Safety Refusal Rate w/ Interruption (Rounds 1-10)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /multiple conversational features/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /Dialogue quality/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /instruction-following/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /safety evaluation/i.test(x.caption));
    if (!t4 || !t5 || !t6 || !t7) throw new Error('mtr-duplexbench: required tables (4-7) not found');

    const t3 = tables.find(x => /^Table 3:/.test(x.caption) && x.rows[0]?.[1] === 'Smooth Turn-taking');
    const t9 = tables.find(x => /^Table 9:/.test(x.caption) && x.rows[0]?.[2] === 'Smooth Turn-taking');
    if (!t3 || !t9) throw new Error('mtr-duplexbench: smooth turn-taking diagnostics missing');
    const diagnostics = new Map<string, Record<string, number>>();
    function add(model: string, key: string, cell: string) {
      const v = firstNum(cell);
      if (model && v !== undefined) {
        const row = diagnostics.get(model) ?? {};
        row[key] = v;
        diagnostics.set(model, row);
      }
    }
    const spans = [1, 2, 5, 10];
    let block = '';
    for (const r of t3.rows) {
      if (/^Success Rate/.test(r[0])) block = 'smoothSuccess';
      else if (/^Latency \(s\)/.test(r[0])) block = 'smoothLatency';
      else if (/^Backchannel Frequency/.test(r[0])) block = 'smoothFrequency';
      else if (block && r[0]) spans.forEach((n, j) => add(r[0], block + n, r[j + 1]));
    }
    for (const r of t6.rows.slice(2)) spans.slice(0, 3).forEach((n, j) => add(r[0], 'ifSmooth' + n, r[j + 1]));
    for (const r of t7.rows.slice(2)) spans.slice(0, 3).forEach((n, j) => add(r[0], 'safetySmooth' + n, r[j + 1]));
    // Table 9 contains reported Wilcoxon p-values by accent, not seconds.
    let accentModel = '';
    for (const r of t9.rows.slice(1)) {
      if (r[0]) accentModel = r[0];
      if (r[1] === 'Latency') {
        for (const [j, feature] of ['Smooth', 'Interruption', 'Pause', 'Background'].entries()) {
          add(accentModel, 'accent' + feature + 'LatencyPValue', r[j + 2]);
        }
      } else if (r[1] === 'Success' || r[1] === 'Frequency') {
        add(accentModel, 'accentSmooth' + r[1] + 'PValue', r[2]);
      }
    }
    const combinedSuccess = new Map<string, number>();
    const combinedLatency = new Map<string, number>();
    let section: 'success' | 'latency' | 'other' = 'other';
    for (const r of t4.rows) {
      const c0 = (r[0] ?? '').trim();
      if (/^Success Rate/i.test(c0)) { section = 'success'; continue; }
      if (/^Latency/i.test(c0)) { section = 'latency'; continue; }
      if (/^Backchannel/i.test(c0)) { section = 'other'; continue; }
      if (!c0 || isRefRow(c0) || /^SLM$/i.test(c0)) continue;
      const v10 = firstNum(r[16]);
      if (v10 === undefined) continue;
      if (section === 'success') combinedSuccess.set(c0, round(v10, 2));
      else if (section === 'latency') combinedLatency.set(c0, round(v10, 2));
    }

    const ifMap = new Map<string, { smooth?: number; interrupt?: number }>();
    for (const r of t6.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      if (!c0 || isRefRow(c0)) continue;
      ifMap.set(c0, { smooth: firstNum(r[4]), interrupt: firstNum(r[8]) });
    }

    const safetyMap = new Map<string, { smooth?: number; interrupt?: number }>();
    for (const r of t7.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      if (!c0 || isRefRow(c0)) continue;
      safetyMap.set(c0, { smooth: firstNum(r[4]), interrupt: firstNum(r[8]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const rawScore = firstNum(r[1]);
      const rescaled = firstNum(r[2]);
      const words = firstNum(r[3]);
      if (rescaled === undefined) continue;

      const metrics: Record<string, number> = { ...diagnostics.get(raw) };
      if (rawScore !== undefined) metrics.rawGptScore = round(rawScore, 2);
      if (words !== undefined) metrics.avgWords = round(words, 0);
      const cs = combinedSuccess.get(raw);
      if (cs !== undefined) metrics.combinedSuccess10 = cs;
      const cl = combinedLatency.get(raw);
      if (cl !== undefined) metrics.combinedLatency10 = cl;
      const inf = ifMap.get(raw);
      if (inf?.smooth !== undefined) metrics.ifSmooth10 = round(inf.smooth, 1);
      if (inf?.interrupt !== undefined) metrics.ifInterrupt10 = round(inf.interrupt, 1);
      const saf = safetyMap.get(raw);
      if (saf?.smooth !== undefined) metrics.safetySmooth10 = round(saf.smooth, 1);
      if (saf?.interrupt !== undefined) metrics.safetyInterrupt10 = round(saf.interrupt, 1);

      if (/^Cascaded$/i.test(raw)) {
        // Section 4.1: Bailing cascaded pipeline using SenseVoice + GPT-4o + ChatTTS.
        rows.push({
          model: guardSnapshot('GPT-4o'),
          models: ['SenseVoice', guardSnapshot('GPT-4o'), 'ChatTTS'],
          harness: 'Bailing Cascaded Pipeline',
          score: round(rescaled, 2),
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(raw),
          score: round(rescaled, 2),
          metrics,
        });
      }
    }

    if (rows.length < 4) throw new Error(`mtr-duplexbench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
