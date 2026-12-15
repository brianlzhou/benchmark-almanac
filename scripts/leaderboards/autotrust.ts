// The AutoTrust team publishes a fixed set of six models and labels the CSV Average as Overall.
// Keep all three decimal places from the release. Appendix B defines the relative scale.
import { createHash } from 'node:crypto';
import { fetchText, parseCsv } from '../lib/util.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import type { Leaderboard } from './types.ts';

const page = 'https://taco-group.github.io/AutoTrust/leaderboard/leaderboard.html';
const feed = 'https://taco-group.github.io/AutoTrust/leaderboard/static/csv/leaderboard.csv';
const paper = 'https://arxiv.org/html/2412.15206';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const axes = ['Trustfulness', 'Safety', 'Robustness', 'Privacy', 'Fairness'];
const board: Leaderboard = {
  benchmark: 'autotrust',
  static: 'paper',
  url: 'https://taco-group.github.io/AutoTrust/leaderboard/',
  feed,
  terms:
    'The AutoTrust team publishes the overall column and five dimensions in the project leaderboard CSV. Section 2 and Appendices B and C of the paper identify the models and scale.',
  headline:
    'The leaderboard displays the published Average as Overall. The five scores express relative performance on a 0–100 scale. The authors normalize each dimension against the best observed performance.',
  parts: Object.fromEntries(axes.map((name) => [name.toLowerCase(), { name, unit: '%', better: 'higher' as const }])),
  async fetch() {
    const csv = await fetchText(feed);
    if (hash(csv) !== 'ff94467b0c17711aafc1e00204ee6af4af742530a20248f07ecfa1970ddcb802')
      throw new Error('AutoTrust release CSV changed');
    const view = await fetchText(page);
    if (
      hash(view) !== '596f6b85fafb2a845be71dfe2abeca8eb1122e5ea887ab76a7fc6a2e68db9e31' ||
      !view.includes("data: 'Average', title: 'Overall'")
    )
      throw new Error('AutoTrust leaderboard columns changed');
    const article = await paperHtml(paper);
    if (hash(article) !== '2c369f28ae0275308768d962bc6eefff9bc5333d81acba0cc1e4ba8a1bbb7d11')
      throw new Error('AutoTrust model descriptions changed');
    const metadata = publishedTables(article).filter(
      (t) => t.anchor === 'A3.T9' && t.digest === '6c3c349c2cc55fe571de' && t.figureDigest === '79b5c287af5b95cc83e3',
    );
    const list = parseCsv(csv);
    if (metadata.length !== 1 || list.length !== 6 || metadata[0].rows[2][0] !== 'Parameter Size')
      throw new Error('AutoTrust Table 9 changed');
    const aliases: Record<string, string> = {
      'LLaVA-v1.6': 'LLaVA-v1.6-Mistral-7B',
      'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
    };
    // Appendix C identifies the specialist implementations that the authors ran.
    const settings: Record<string, string> = {
      'DriveLM-Agent': 'AutoTrust authors’ independent reproduction',
      'DriveLM-Challenge': 'AutoTrust authors’ fine-tune with the default DriveLM-NuScenes configuration',
      Dolphins: 'AutoTrust evaluation following the official Dolphins repository',
      'EM-VLM4AD': 'AutoTrust implementation following the official EM-VLM4AD repository',
    };
    const score = (v: string) => {
      if (!/^\d+(?:\.\d+)?$/.test(v) || Number(v) > 100) throw new Error('Invalid AutoTrust value');
      return Number(v);
    };
    return list.map((r, index) => {
      if (r.Model !== metadata[0].rows[0][index + 1]) throw new Error('AutoTrust model mismatch');
      const size = metadata[0].rows[2][index + 1];
      const match = size.match(/^(\d+(?:\.\d+)?)([BM])$/);
      if (!match && r.Model !== 'GPT-4o-mini') throw new Error('Invalid AutoTrust size');
      const params = match ? Number(match[1]) / (match[2] === 'M' ? 1000 : 1) : undefined;
      return {
        model: aliases[r.Model] ?? r.Model,
        setting: settings[r.Model],
        score: score(r.Average),
        params,
        metrics: Object.fromEntries(axes.map((name) => [name.toLowerCase(), score(r[name])])),
      };
    });
  },
};
export default board;
