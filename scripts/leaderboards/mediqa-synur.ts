// MEDIQA-SYNUR 2026, official results sheet linked from the task website.
// The organizers publish the test set and scorer. HSE NLP supplies separate
// individual test runs and their unrounded micro P/R/F1 in competition_logs.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const sheet = 'https://docs.google.com/spreadsheets/d/147r7aYoBbZY-BMd4Kg00XwhHOFCJqL4616b5JrtH-UA';
const feed = sheet + '/export?format=csv';
const team = 'Rebell-Leader/MEDIQA-SYNUR-HSE_NLP';
const raw = 'https://raw.githubusercontent.com/' + team + '/HEAD/';
const logs = raw + 'competition_logs.md';
const qwen = 'Qwen3-VL-235B-A22B-Instruct-FP8';
const gpt5 = 'gpt-5-2025-08-07';
function fraction(s: string) {
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(s)) throw new Error('Invalid MEDIQA-SYNUR metric');
  return Number(s);
}

const board: Leaderboard = {
  benchmark: 'mediqa-synur', url: sheet + '/edit?usp=sharing', feed,
  terms: 'The organizers link this public Google Sheet under Official Results on the MEDIQA-SYNUR 2026 website.',
  headline: 'Micro F1 on the 2026 test set, with the organizer baseline unranked. Each official entry represents the submitted system.',
  verified: 'Code verified by the MEDIQA organizers',
  harnesses: 'system',
  sources: {
    hse: { name: 'HSE NLP', url: 'https://github.com/' + team + '#-top-results', feed: logs,
      terms: 'HSE NLP publishes the full test scores, competition logs and model identifiers in its public repository.' },
  },
  stats: {
    precision: {name:'Precision', unit:'score', better:'higher'},
    recall: {name:'Recall', unit:'score', better:'higher'},
    rank: {name:'Official rank', unit:'count', better:'lower'},
  },
  async fetch() {
    const official = parseCsv(await fetchText(feed));
    if (official.length !== 14 || new Set(official.map(r => r.submission_id)).size !== 14) throw new Error('Review MEDIQA-SYNUR sheet');
    const rows = official.map((r, i): LeaderboardRow => {
      const id = r.submission_id, name = r.Team, username = r['Codabench Username'];
      const repo = r['GitHub Repo']?.replace(/^https:\/\/github\.com\//, '');
      if (!/^\d{6}$/.test(id) || !name || !username || r['Codabench status'] !== 'Finished' ||
          r['Code Verfification'] !== 'YES' || r['Rank '] !== (i ? String(i) : '*') ||
          (i ? !/^[\w.-]+\/[\w.-]+$/.test(repo) : id !== '521052' || !!repo)) {
        throw new Error('Review MEDIQA-SYNUR submission ' + id);
      }
      const row: LeaderboardRow = {
        model:name, score:fraction(r.F1), submitter:name, verified:true,
        setting:(i ? '' : 'Unranked baseline, ') + 'Codabench ' + id + ' (' + username + ')',
        ...(repo ? {link: 'https://github.com/' + repo} : {}),
        metrics:{precision:fraction(r.Precision), recall:fraction(r.Recall), ...(i ? {rank:i} : {})},
      };
      // Team readmes specify these systems. Other submissions keep the team
      // name where the sheet does not identify a particular model or variant.
      if (id === '524360' && name === 'SQUCS') {
        row.harness = name;
        row.model = 'LLaMA-3.3 (Ollama)';
        row.setting += ', temperature 0, segmentation, suppression table, precision filter, batch 25';
      }
      if (id === '526113' && name === 'Lakefront AI Ramblers') {
        row.setting += ', BGE + BM25 retrieval, self-consistency voting and verification';
      }
      return row;
    });
    const hse = rows.find(r => r.model === 'HSE NLP' && r.metrics!.rank === 4 && r.link === 'https://github.com/' + team);
    const readme = await fetchText(raw + 'README.md');
    const config = await fetchText(raw + 'src/config.py');
    const log = (await fetchText(logs)).split(/\r?\n/);
    const top = markdownTables(readme).find(t => t[0].join('|') === 'Model|Approach|F1|Precision|Recall');
    if (!hse || !top || top.length !== 7 || !readme.includes('official test set (micro P/R/F1') ||
        !readme.includes('Qwen-235B RAG** and **GPT-5 0-shot') ||
        !['Qwen/' + qwen,gpt5,'gpt-5-nano-2025-08-07','gpt-4o'].every(x => config.includes('model_id="' + x + '"'))) {
      throw new Error('Review MEDIQA-SYNUR HSE submissions');
    }
    // Use only the team's published Top Results. Cross-check all three fields
    // with the log and keep the sheet's precision on the one shared row.
    const runs: [string, string, string, string][] = [
      ['Qwen-235B','ACE Ensemble (v2)',qwen,'dw_qwen_235b_0-shot_test_ACE_v1_ENSEMBLE_REPAIRED_PARTIAL'],
      ['Qwen-235B','Dynamic RAG (5-shot)',qwen,'dw_qwen_235b_5-shot-dynamic_test__RAG_REPAIRED_PARTIAL'],
      ['GPT-5','0-shot',gpt5,'gpt-5 0-shot repaired partial'],
      ['Qwen-235B','0-shot',qwen,'dw_qwen_235b_0-shot_test_REPAIRED_PARTIAL'],
      ['GPT-4o','0-shot','GPT-4o (HSE NLP, snapshot unspecified)','gpt-4o-0-shot repaired partial'],
      ['GPT-5-nano','0-shot','gpt-5-nano-2025-08-07','gpt-5-nano 0-shot'],
    ];
    for (const [label, approach, model, run] of runs) {
      const entry = top.find(r => r[0] === label && r[1] === approach);
      const match = log.find(l => l.startsWith(run + ' prec_label='))?.match(/ prec (0\.\d+) rec (0\.\d+) f-1 (0\.\d+)$/);
      if (!entry || !match) throw new Error('Missing MEDIQA-SYNUR test run ' + run);
      const [precision,recall,score] = match.slice(1).map(fraction);
      if ([score, precision, recall].some((v,i) => v.toFixed(4) !== entry[2+i])) throw new Error('HSE test run mismatch');
      if (approach.startsWith('ACE')) {
        if ([score,precision,recall].some((v,i) => Number(v.toFixed(8)) !== [hse.score,hse.metrics!.precision,hse.metrics!.recall][i])) {
          throw new Error('MEDIQA-SYNUR ACE result changed');
        }
        hse.model = model;
        hse.models = [model,gpt5];
        hse.harness = 'HSE NLP ACE';
        hse.setting += ', ' + approach + ', Qwen 5-shot RAG and GPT-5 zero-shot';
      } else {
        rows.push({model, score, submitter:'HSE NLP', source:'hse', setting:approach,
          ...(approach.startsWith('Dynamic') ? {harness:'HSE NLP Dynamic RAG'} : {}),
          link:'https://github.com/' + team + '/blob/HEAD/competition_logs.md', metrics:{precision,recall}});
      }
    }
    return rows;
  },
};
export default board;
