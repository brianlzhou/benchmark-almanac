import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2310.02932';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'climate-information-llm-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Evaluating LLMs for Climate Information (arXiv:2310.02932, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    style: { name: 'Style', group: 'Presentational', unit: 'score', better: 'higher' },
    clarity: { name: 'Clarity', group: 'Presentational', unit: 'score', better: 'higher' },
    correctness: { name: 'Correctness', group: 'Presentational', unit: 'score', better: 'higher' },
    tone: { name: 'Tone', group: 'Presentational', unit: 'score', better: 'higher' },
    accuracy: { name: 'Accuracy', group: 'Epistemological', unit: 'score', better: 'higher' },
    specificity: { name: 'Specificity', group: 'Epistemological', unit: 'score', better: 'higher' },
    completeness: { name: 'Completeness', group: 'Epistemological', unit: 'score', better: 'higher' },
    uncertainty: { name: 'Uncertainty', group: 'Epistemological', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean climate-science communication quality rating (1 to 5 scale) averaged across all four presentational dimensions (Table 3) and four epistemological dimensions (Table 4) under standard human-assisted evaluation in arXiv:2310.02932. Higher is better. Unassisted rater-ablation rows are excluded, and undated ChatGPT, InstructGPT-turbo, and GPT-4 snapshots are guarded.',
  aliases: {
    'InstructGPT (davinci-003)': 'davinci-003',
    'InstructGPT (davinci-002)': 'davinci-002',
    'PaLM-2 (text-bison)': 'text-bison-001',
  },
  stats: {
    omitsTimeAgreement: { name: 'Rater agreement on omission of time', unit: '%', note: 'Pairwise agreement among raters on this issue in Table 14.' },
    omitsTime: { name: 'Does not address time', unit: '%', better: 'lower', note: 'Percentage of rater-identified issues under this label in Table 7.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table 3:\s*Results along the presentational dimensions/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:\s*Results along the epistemological dimensions/i.test(t.caption));
    if (!t3 || !t4) throw new Error('climate-information-llm-eval: Tables 3 or 4 not found');

    const epMap = new Map<string, [number, number, number, number]>();
    for (const r of t4.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const acc = firstNum(r[1]);
      const spec = firstNum(r[3]);
      const comp = firstNum(r[5]);
      const unc = firstNum(r[7]);
      if (name && acc !== undefined && spec !== undefined && comp !== undefined && unc !== undefined) {
        epMap.set(name, [acc, spec, comp, unc]);
      }
    }

    const issues = tables.find((t) => /^Table 7\b.*specific issues identified by raters/i.test(t.caption));
    const timeIssue = issues?.rows.find((r) => r[0] === 'does not address time');
    const agreement = tables.find((t) => /^Table 14\b.*Pairwise agreement/.test(t.caption));
    const matchHeaders = agreement && issues && JSON.stringify(agreement.rows.slice(0, 2)) === JSON.stringify(issues.rows.slice(0, 2));
    const agreementIssue = matchHeaders ? agreement.rows.find((r) => r[0] === 'does not address time') : undefined;
    const timeByName = new Map<string, number>();
    const agreementByName = new Map<string, number>();
    if (issues && timeIssue) {
      let family = '';
      for (let c = 1; c < issues.rows[0].length; c++) {
        family = issues.rows[0][c] || family;
        const variant = issues.rows[1]?.[c];
        const label = variant ? family + ' (' + variant + ')' : family;
        if (agreementIssue && /^\d+(?:\.\d+)?$/.test(agreementIssue[c])) agreementByName.set(label, Number(agreementIssue[c]));
        if (/^\d+(?:\.\d+)?$/.test(timeIssue[c])) timeByName.set(label, Number(timeIssue[c]));
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || /no assistance/i.test(name)) continue;
      const style = firstNum(r[1]);
      const clarity = firstNum(r[3]);
      const correctness = firstNum(r[5]);
      const tone = firstNum(r[7]);
      const ep = epMap.get(name);
      if (style === undefined || clarity === undefined || correctness === undefined || tone === undefined || !ep) {
        continue;
      }
      const [accuracy, specificity, completeness, uncertainty] = ep;
      let model = name;
      if (/^ChatGPT$/i.test(name)) model = 'GPT-3.5-Turbo (snapshot unspecified)';
      else if (/^InstructGPT \(turbo\)$/i.test(name)) model = 'GPT-3.5-Turbo-Instruct (snapshot unspecified)';
      else if (/^GPT4$/i.test(name)) model = 'GPT-4 (snapshot unspecified)';
      else if (/^Falcon \(180B-Chat\)$/i.test(name)) model = 'Falcon-180B-Chat';
      else model = guardSnapshot(name);

      const omitsTime = timeByName.get(name);
      const omitsTimeAgreement = agreementByName.get(name);
      rows.push({
        model,
        score: round((style + clarity + correctness + tone + accuracy + specificity + completeness + uncertainty) / 8, 2),
        metrics: { ...(omitsTime !== undefined ? { omitsTime } : {}), ...(omitsTimeAgreement !== undefined ? { omitsTimeAgreement } : {}), style, clarity, correctness, tone, accuracy, specificity, completeness, uncertainty },
      });
    }
    if (rows.length !== 7) throw new Error(`climate-information-llm-eval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
