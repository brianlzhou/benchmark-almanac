import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.msit.go.kr/bbs/view.do?bbsSeqNo=42&nttSeqNo=1301&sCode=user';

const report = 'https://www.msit.go.kr/ssm/file/fileDown.do?atchFileNo=54960&fileOrd=2';
const teams = 'https://www.msit.go.kr/bbs/view.do?bbsSeqNo=42&nttSeqNo=1292&sCode=user';
const components = [
  ['math', '수학(2)', 'Mathematics'], ['knowledge', '지식(3)', 'Knowledge'],
  ['long', '장문이해(3)', 'Long-text comprehension'], ['instructions', '지시이행(1)', 'Instruction following'],
  ['korean', '한국어(1)', 'Korean language'], ['reliability', '신뢰성(2.5)', 'Reliability'],
  ['safety', '안전성(1.5)', 'Safety'], ['societal', '사회적안전성(1)', 'Societal safety'],
];
const companies = ['Upstage', 'SK Telecom', 'LG AI Research Institute', 'Motif Technologies'];

const board: Leaderboard = {
  benchmark: 'nia-sovereign-ai-phase-2', url: feed, feed, static: 'paper',
  terms: 'Korea’s Ministry of Science and ICT publishes the Phase 2 report and model list under the terms on its public website.',
  headline: 'The ministry reports the NIA weighted total out of 15 in Annex 2 and rounds it to one decimal place in the announcement.',
  parts: Object.fromEntries(components.flatMap(([key, , name]) => [
    [key, { name, unit: '%', group: 'Raw scores' }],
    [key + 'Points', { name, unit: 'score', group: 'Weighted points' }],
  ])),
  stats: {
    rank: { name: 'NIA rank', unit: 'count', better: 'lower' },
    weightedTotal: { name: 'Weighted total in Annex 2', unit: 'score', better: 'higher',
      note: 'The ministry publishes three decimals. SK Telecom and Upstage differ by 0.003 points.' },
    rawTotal: { name: 'Raw total', unit: 'score', better: 'higher' },
    final: { name: 'Rounded NIA score', unit: 'score', better: 'higher' },
    activeParams: { name: 'Active parameters', unit: 'billions' },
  },
  async fetch() {
    const page = await fetchText(feed);
    const result = page.match(/overall results of NIA benchmark evaluation, SKT ranked 1st with ([\d.]+) points, followed by Upstage in 2nd with ([\d.]+) points, LG AI Research Institute in 3rd with ([\d.]+) points, and Motif in 4th with ([\d.]+) points/);
    if (!result || !page.includes('Phase 2') || !page.includes('atchFileNo=54960&amp;fileOrd=2'))
      throw new Error('Check the Phase 2 NIA report');
    const announced = [result[2], result[1], result[3], result[4]].map(value);
    const participants = siteTable(await fetchText(teams), 'Company|Model (Parameter Scale)|Key Features');
    const annex = (await pdfText(report)).split('\f')[5]?.split(/붙임2\s+NIA 벤치마크 평가 결과/)[1] ?? '';
    if (!/업스테이지\s+SK텔레콤\s+LG AI연구원\s+모티프테크놀로지스/.test(annex) || participants.length !== 4)
      throw new Error('Check Annex 2 team order');
    const lines = annex.split(/\r?\n/).map((s) => s.trim().replace(/\s+/g, ' '));
    function row(label: string, size: number) {
      const matches = lines.filter((s) => s.startsWith(label + ' '));
      const cells = matches[0]?.slice(label.length + 1).split(' ').map(value);
      if (matches.length !== 1 || cells.length !== size) throw new Error('Check NIA row ' + label);
      return cells;
    }
    const values = components.map(([, label]) => row(label, 8));
    const total = row('계(15)', 8);
    const rounded = row('환산(15점 만점)', 4);
    return checked(companies.map((submitter, j) => {
      const entry = participants.find((r) => r[0].text === submitter);
      const name = entry?.[1].text.match(/^(.+?)\s*\((\d+)B-A(\d+)B\)$/);
      if (!name || announced[j] !== rounded[j]) throw new Error('Check NIA results for ' + submitter);
      // The ministry ranks SK Telecom first. Both top totals round to 13.35 in the two-decimal score column.
      const rank = [2, 1, 3, 4][j];
      const weightedTotal = total[2 * j + 1];
      const metrics: Record<string, number> = {
        rank, weightedTotal, rawTotal: total[2 * j], final: rounded[j], activeParams: value(name[3]),
      };
      components.forEach(([key], i) => {
        metrics[key] = values[i][2 * j];
        metrics[key + 'Points'] = values[i][2 * j + 1];
      });
      return { model: name[1], submitter, params: value(name[2]), score: weightedTotal, metrics };
    }), 0, 15);
  },
};
export default board;
