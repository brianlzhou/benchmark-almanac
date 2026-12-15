// Zickfeld et al. published their observations, predictions and per-model estimator in Zenodo v3.
// Reproduce the observed-effect analysis (section 5.4) across all 21 oaths. The pooled r
// checks the input join only. The marginal-effect analysis would require fitting a GLMM.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, parseCsv } from '../lib/util.ts';
import { archiveStats, prediction, report, terms } from '../lib/boards/pub-megastudies.ts';
import { pearson } from '../../src/lib/irt.ts';

const url = 'https://zenodo.org/records/13329833';
const file = (name: string) => url + '/files/' + name + '?download=1';
const feed = file('Forecasting_Merged.csv');
const authors = file('MegaOath_MainAnalysisCode.R');
const observed = file('MegaOath_Final.csv');

async function read(path: string, sha256: string) {
  const bytes = new Uint8Array(await fetchBytes(path));
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('MegaOath v3 changed at ' + path);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// Equivalent to cor(x, y, method="kendall") in R, including ties.
function kendall(x: number[], y: number[]) {
  let xy = 0, xx = 0, yy = 0;
  for (let i = 1; i < x.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = Math.sign(x[i] - x[j]), b = Math.sign(y[i] - y[j]);
      xy += a * b;
      xx += a * a;
      yy += b * b;
    }
  }
  return xy / Math.sqrt(xx * yy);
}

const board: Leaderboard = {
  benchmark: 'megaoath-forecasting-survey', static: 'paper', url, feed,
  terms: 'Janis H. Zickfeld et al., MegaOath datasets and analysis code, Zenodo 13329833, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).',
  headline: 'The authors’ section 5.4 scores each model by Pearson correlation between its forecasts and the observed effects of all 21 oaths on tax compliance.',
  sources: { ashokkumar: { name: 'Ashokkumar et al.', url: report + '#Fig2', feed: report, terms } },
  stats: {
    ...archiveStats,
    adjusted: { name: 'Correlation adjusted for effect-size uncertainty', unit: 'score', better: 'higher' },
    kendall: { name: 'Kendall’s tau-b', unit: 'score', better: 'higher', note: 'Rank correlation with observed effects, including ties.' },
    oaths: { name: 'Oaths forecast', unit: 'count' },
  },
  async fetch() {
    // The script is a source document. Its contents are never executed.
    const script = await read(authors, '896fbb438b14cc8656ebc9b34320ea663077a2f874a0b9db992c4ad11364ac7b');
    if (!script.includes('effect = (mean(Tax_Compliance,na.rm=T) - control_tc)*100') ||
        !script.includes('Oath_ID = treatment - 1') || !script.includes('obs = cor(effect, obs_effect)') ||
        !script.includes('obs_k = cor(effect, obs_effect, method="kendall")')) throw new Error('MegaOath analysis changed');
    const forecast = parseCsv(await read(feed, '7ccce0fdd77753a7dea1c5f092bd47a59f533220eba8491b753ec748048e149b'));
    const study = parseCsv(await read(observed, '8e53af9a031af55c6859537dee8b4d5c7a544d0ce4093df1fed635dc8e9d5707'));
    if (study.length !== 21506 || forecast.length !== 6972) throw new Error('Incomplete MegaOath sample');

    // Lines 218–224, 1470–1482. Treatment 1 is the control and treatments 2–22 are oaths 1–21.
    const groups = Array.from({ length: 22 }, () => ({ total: 0, count: 0 }));
    for (const row of study) {
      const group = groups[Number(row.treatment) - 1], value = Number(row.Tax_Compliance);
      if (!group || !row.Tax_Compliance || !(value >= 0 && value <= 1)) throw new Error('Unexpected MegaOath observation');
      group.total += value;
      group.count++;
    }
    if (groups.some(g => g.count < 918 || g.count > 1032)) throw new Error('Incomplete MegaOath treatment');
    const [control, ...means] = groups.map(g => g.total / g.count);
    const effects = means.map(v => (v - control) * 100);

    // Lines 1758–1760, 1860–1885. Each model made exactly one forecast per oath.
    const models = ['ChatGPT 4.0 (snapshot unspecified)', 'Bard (snapshot unspecified)', 'LLAMA2 (size unspecified)'];
    const forecasts = models.map(() => Array<number>(21).fill(NaN));
    for (const row of forecast) {
      if (row.Population !== '5') continue;
      const values = forecasts[Number(row.ID) - 365], i = Number(row.Oath_ID) - 1, v = Number(row.Compliance);
      if (!values || !Number.isNaN(values[i]) || !row.Compliance || !(Math.abs(v) <= 100)) {
        throw new Error('Unexpected or duplicate MegaOath forecast');
      }
      values[i] = v;
    }
    const pooled = effects.map((_, i) => forecasts.reduce((sum, x) => sum + x[i], 0) / forecasts.length);
    if (!(Math.abs(pearson(pooled, effects) - 0.15722) < 0.00001)) throw new Error('MegaOath section 5.1 check failed');
    const results: LeaderboardRow[] = forecasts.map((x, i) => {
      const score = pearson(x, effects), tau = kendall(x, effects);
      if (!Number.isFinite(score + tau)) throw new Error('Incomplete MegaOath correlation');
      // cor.test() defaults to a two-sided 95% confidence interval using the Fisher transform.
      const z = Math.atanh(score), delta = 1.959963984540054 / Math.sqrt(x.length - 3);
      return {
        model: models[i], setting: 'Observed effects versus no oath, ID ' + (365 + i), score,
        low: Math.tanh(z - delta), high: Math.tanh(z + delta), metrics: { kendall: tau, oaths: x.length },
      };
    });
    results.push({ ...await prediction('Zickfeld'), source: 'ashokkumar' });
    return results;
  },
};
export default board;
